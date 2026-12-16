import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../lib/api';
import './home-editor.css';
import { Field, blank, type Value } from './ContentFields';
import { academicTemplateSection } from '@vsmedu/contracts/academics';
import { FaqSectionEditor, type FaqContent } from './FaqSectionEditor';
import { type AcademicsPageEditorConfig, aictePageConfig, aimaPageConfig, facultyPageConfig } from './academicsPageConfigs';
import { actionAllowed, useRoleActions } from './roleActions';

type Document = { content: Value; updatedAt: string | null };
type Upload = { src: string; alt: string; width: number; height: number };

const WEB_BASE = import.meta.env.VITE_WEB_BASE_URL ?? 'http://localhost:3000';

/**
 * Admin list/bulk responses may omit newer section keys until the API is redeployed (e.g. `faq`).
 * Fill gaps from embedded defaults so every card gets a document (`updatedAt: null` = not yet in DB).
 */
function mergeDocumentsWithDefaults(
  loaded: Record<string, Document>,
  config: AcademicsPageEditorConfig
): Record<string, Document> {
  const out = { ...loaded };
  for (const key of config.sections) {
    if (!out[key]) {
      out[key] = {
        content: config.defaults[key] as Value,
        updatedAt: null,
      };
    }
  }
  // Older API responses may still contain the combined Year 1 introduction.
  // Place the two editable headings before the table rows even for those records.
  const course = out['course-modules'];
  if (config === aimaPageConfig && course && course.content && typeof course.content === 'object' && !Array.isArray(course.content)) {
    const { year1Intro, year1Module1Heading, year1Module2Heading, ...remaining } = course.content;
    const defaults = config.defaults['course-modules'] as Record<string, Value>;
    const legacy = typeof year1Intro === 'string' ? year1Intro.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/\s+/g, ' ').trim() : '';
    const split = legacy.search(/\bModule\s*2\b/i);
    out['course-modules'] = { ...course, content: {
      year1Module1Heading: year1Module1Heading ?? (split >= 0 ? legacy.slice(0, split).trim() : legacy || defaults.year1Module1Heading),
      year1Module2Heading: year1Module2Heading ?? (split >= 0 ? legacy.slice(split).trim() : defaults.year1Module2Heading),
      ...remaining,
    } };
  }
  return out;
}

export function AcademicsPageEditor({
  canEdit,
  config,
  mapDocumentsLoaded,
  mapBulkSavePayload,
}: {
  canEdit: boolean;
  config: AcademicsPageEditorConfig;
  /** Transform flat API keys into section keys shown in this editor (e.g. spec pages). */
  mapDocumentsLoaded?: (raw: Record<string, Document>) => Record<string, Document>;
  /** Wrap bulk PATCH body — default `{ sections }`. */
  mapBulkSavePayload?: (sections: Record<string, Document>) => Record<string, unknown>;
}) {
  const { pathname } = useLocation();
  const actionSettings = useRoleActions();
  const allowEdit = actionAllowed(actionSettings, pathname, 'edit');
  const allowAdd = actionAllowed(actionSettings, pathname, 'add');
  const [documents, setDocuments] = useState<Record<string, Document>>({});
  const [dirtyKeys, setDirtyKeys] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [uploads, setUploads] = useState(0);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function loadAll() {
    setLoading(true);
    setError('');
    try {
      const raw = (await api<{ data: Record<string, Document> }>(config.apiList)).data;
      const mapped = mapDocumentsLoaded ? mapDocumentsLoaded(raw) : raw;
      setDocuments(mergeDocumentsWithDefaults(mapped, config));
      setDirtyKeys(new Set());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : config.loadError);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAll();
  }, [config.apiList]);

  useEffect(() => {
    if (dirtyKeys.size === 0) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirtyKeys]);

  async function upload(file: File): Promise<Upload> {
    if (file.size > 2 * 1024 * 1024) throw new Error('Image must be less than 2 MB');
    setUploads((count) => count + 1);
    try {
      return (
        await api<{ data: Upload }>('/admin/home-media', {
          method: 'POST',
          body: file,
          headers: { 'Content-Type': file.type, 'X-File-Name': encodeURIComponent(file.name) },
        })
      ).data;
    } finally {
      setUploads((count) => count - 1);
    }
  }

  async function uploadReport(file: File) {
    if (file.type !== 'application/pdf' || file.size > 20 * 1024 * 1024) throw new Error('Choose a PDF file of up to 20 MB');
    setUploads((count) => count + 1);
    try {
      return (await api<{ data: { src: string } }>('/admin/about/eoa-report/file', {
        method: 'POST', body: file,
        headers: { 'Content-Type': 'application/pdf', 'X-File-Name': encodeURIComponent(file.name) },
      })).data.src;
    } finally { setUploads((count) => count - 1); }
  }

  function change(key: string, content: Value) {
    setDocuments((prev) => ({ ...prev, [key]: { ...prev[key], content } }));
    setDirtyKeys((prev) => new Set(prev).add(key));
    setMessage('');
  }

  async function saveAll() {
    if (dirtyKeys.size === 0) return;
    setBusy(true);
    setMessage('');
    setError('');
    const sections = Object.fromEntries([...dirtyKeys].map((key) => [key, documents[key]]));
    try {
      const body = mapBulkSavePayload
        ? mapBulkSavePayload(sections)
        : { sections };
      const result = await api<{ data: Record<string, Document> }>(config.apiBulk, {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
      const savedRaw = result.data;
      const mappedSaved = mapDocumentsLoaded ? mapDocumentsLoaded(savedRaw) : savedRaw;
      setDocuments((prev) =>
        mergeDocumentsWithDefaults(
          { ...prev, ...mappedSaved },
          config
        )
      );
      const count = dirtyKeys.size;
      setDirtyKeys(new Set());
      setMessage(config.successMessage(count));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : config.saveError);
    } finally {
      setBusy(false);
    }
  }

  function discard() {
    if (dirtyKeys.size && window.confirm('Discard all unsaved changes and reload the saved content?')) void loadAll();
  }

  const dirtyCount = dirtyKeys.size;
  const readOnly = !canEdit || !allowEdit || busy || uploads > 0;

  return (
    <div className="cms-editor cms-home-page-editor">
      <header className="page-heading">
        <div>
          <nav className="cms-breadcrumbs" aria-label="Breadcrumb">
            <span>Website Pages</span>
            <span className="cms-breadcrumb-sep">/</span>
            <span>{config.breadcrumbs.group}</span>
            {config.breadcrumbs.parent && (
              <>
                <span className="cms-breadcrumb-sep">/</span>
                <span>{config.breadcrumbs.parent}</span>
              </>
            )}
            <span className="cms-breadcrumb-sep">/</span>
            <span className="cms-breadcrumb-current">{config.breadcrumbs.current}</span>
          </nav>
          <h1>{config.title}</h1>
          <p className="page-description">{config.description}</p>
        </div>
        <div className="cms-heading-actions">
          <a href={`${WEB_BASE}${config.liveUrl}`} target="_blank" rel="noopener noreferrer" className="cms-primary">
            View Live Page ↗
          </a>
        </div>
      </header>

      {error && (
        <div className="cms-error cms-top-error" role="alert">
          {error}
          <button type="button" onClick={() => void loadAll()} className="cms-btn-reload">
            Reload saved content
          </button>
        </div>
      )}

      {loading ? (
        <div className="cms-loading-card">
          <span className="button-spinner" />
          <p>{config.loadingLabel}</p>
        </div>
      ) : (
        <div className="cms-sections-stream">
          {config.sections.map((key) => {
            const doc = documents[key];
            const isDirty = dirtyKeys.has(key);
            const master = config.masterLinks[key];
            return (
              <section
                key={key}
                id={`section-${key}`}
                className={`cms-section-card ${isDirty ? 'cms-section-card--dirty' : ''}`}
                aria-labelledby={`heading-${key}`}
              >
                <div className="cms-section-card-header">
                  <div className="cms-section-card-title-group">
                    <div>
                      <h2 id={`heading-${key}`} className="cms-section-card-heading">
                        {config.labels[key] ?? key}
                      </h2>
                      <p className="cms-section-card-subheading">{config.subtitles[key] ?? ''}</p>
                    </div>
                  </div>
                  <div className="cms-section-card-header-actions">
                    {isDirty && <span className="cms-dirty-pill">Unsaved edits</span>}
                    <span className="cms-section-pill">
                      {config.sectionPillPrefix} Section: #{config.anchors[key] ?? key}
                    </span>
                    {master && (
                      <Link to={master.to} className="cms-master-link-btn">
                        {master.label}
                      </Link>
                    )}
                  </div>
                </div>
                <div className="cms-section-card-body">
                  {doc ? (
                    key === 'faq' ? (
                      <FaqSectionEditor
                        content={(doc.content as FaqContent) ?? {}}
                        readOnly={readOnly}
                        metaFields={config.faq?.metaFields}
                        richAnswers={config.faq?.richAnswers}
                        onChange={(next) => change(key, next as Value)}
                      />
                    ) : key === 'mandatoryDisclosure' && doc.content && typeof doc.content === 'object' && !Array.isArray(doc.content) ? (
                      <fieldset className="cms-fields">
                        <div className="cms-report-upload cms-field--long">
                          <span className="cms-field-label">Mandatory Disclosure PDF</span>
                          <div className="cms-report-upload-card">
                            <span className="cms-report-upload-icon" aria-hidden="true">PDF</span>
                            <div className="cms-report-upload-details">
                              <strong>{typeof doc.content.pdfHref === 'string' && doc.content.pdfHref ? doc.content.pdfHref.split('/').pop() || 'Current PDF' : 'No PDF uploaded'}</strong>
                              <small>PDF file, up to 20 MB</small>
                              <div className="cms-report-upload-actions">
                                <label className={`cms-report-upload-button${readOnly ? ' is-disabled' : ''}`}>
                                  {uploads > 0 ? 'Uploading…' : doc.content.pdfHref ? 'Replace PDF' : 'Upload PDF'}
                                  <input className="cms-visually-hidden" type="file" accept="application/pdf,.pdf" disabled={readOnly} onChange={event => {
                                    const file = event.target.files?.[0];
                                    event.target.value = '';
                                    if (file) void uploadReport(file).then(src => change(key, { ...(doc.content as Record<string, Value>), pdfHref: src })).catch(cause => setError(cause instanceof Error ? cause.message : 'PDF upload failed'));
                                  }} />
                                </label>
                                {typeof doc.content.pdfHref === 'string' && doc.content.pdfHref && (
                                  <button type="button" className="cms-report-upload-button cms-report-upload-delete" disabled={readOnly || uploads > 0} onClick={() => {
                                    if (window.confirm('Remove the Mandatory Disclosure PDF? After you save the page, the menu item opens the AICTE PGDM page instead.')) {
                                      change(key, { ...(doc.content as Record<string, Value>), pdfHref: '' });
                                    }
                                  }}>
                                    Delete PDF
                                  </button>
                                )}
                              </div>
                            </div>
                            {typeof doc.content.pdfHref === 'string' && doc.content.pdfHref && <a className="cms-report-upload-view" href={doc.content.pdfHref.startsWith('/') ? `${WEB_BASE}${doc.content.pdfHref}` : doc.content.pdfHref} target="_blank" rel="noopener noreferrer">View PDF ↗</a>}
                          </div>
                          <small className="cms-report-upload-hint">Save the page after uploading or deleting to publish the change.</small>
                        </div>
                      </fieldset>
                    ) : config.apiList === '/admin/about/eoa-report' && key === 'report' && doc.content && typeof doc.content === 'object' && !Array.isArray(doc.content) ? (
                      <fieldset className="cms-fields">
                        {Object.entries(doc.content).filter(([field]) => field !== 'linkHref').map(([field, value]) => <Field key={field} name={field} value={value} template={value} readOnly={readOnly} onUpload={upload} onChange={next => change(key, { ...(doc.content as Record<string, Value>), [field]: next })} />)}
                        <div className="cms-report-upload cms-field--long">
                          <span className="cms-field-label">EOA report PDF</span>
                          <div className="cms-report-upload-card">
                            <span className="cms-report-upload-icon" aria-hidden="true">PDF</span>
                            <div className="cms-report-upload-details">
                              <strong>{typeof doc.content.linkHref === 'string' && doc.content.linkHref ? doc.content.linkHref.split('/').pop() || 'Current report' : 'No report selected'}</strong>
                              <small>PDF file, up to 20 MB</small>
                              <div className="cms-report-upload-actions">
                                <label className={`cms-report-upload-button${readOnly ? ' is-disabled' : ''}`}>
                                  {uploads > 0 ? 'Uploading…' : doc.content.linkHref ? 'Replace PDF' : 'Upload PDF'}
                                  <input className="cms-visually-hidden" type="file" accept="application/pdf,.pdf" disabled={readOnly} onChange={event => {
                                    const file = event.target.files?.[0];
                                    event.target.value = '';
                                    if (file) void uploadReport(file).then(src => change(key, { ...(doc.content as Record<string, Value>), linkHref: src })).catch(cause => setError(cause instanceof Error ? cause.message : 'PDF upload failed'));
                                  }} />
                                </label>
                                {typeof doc.content.linkHref === 'string' && doc.content.linkHref && (
                                  <button type="button" className="cms-report-upload-button cms-report-upload-delete" disabled={readOnly || uploads > 0} onClick={() => {
                                    if (window.confirm('Remove the EOA report PDF? After you save the page, the report button is hidden on the website until you upload a new PDF.')) {
                                      change(key, { ...(doc.content as Record<string, Value>), linkHref: '' });
                                    }
                                  }}>
                                    Delete PDF
                                  </button>
                                )}
                              </div>
                            </div>
                            {typeof doc.content.linkHref === 'string' && doc.content.linkHref && <a className="cms-report-upload-view" href={doc.content.linkHref.startsWith('/') ? `${WEB_BASE}${doc.content.linkHref}` : doc.content.linkHref} target="_blank" rel="noopener noreferrer">View report ↗</a>}
                          </div>
                          <small className="cms-report-upload-hint">Save the page after uploading or deleting to publish the change.</small>
                        </div>
                      </fieldset>
                    ) : key === 'advantage' && doc.content && typeof doc.content === 'object' && !Array.isArray(doc.content) ? (
                      <>
                        <Field name="title" value={doc.content.title} template={doc.content.title} readOnly={readOnly} onUpload={upload} onChange={title => change(key, { ...(doc.content as Record<string, Value>), title })} />
                        <Field name="advantageSteps" value={doc.content.steps} template={(config.defaults[key] as Record<string, Value>).steps} readOnly={readOnly} onUpload={upload} onChange={steps => change(key, { ...(doc.content as Record<string, Value>), steps })} />
                      </>
                    ) : (
                      <Field
                        name=""
                        hideLegend
                        value={doc.content}
                        template={config.defaults[key] as unknown as Value}
                        readOnly={readOnly}
                        onUpload={upload}
                        onChange={(content) => change(key, content)}
                      />
                    )
                  ) : (
                    <p className="cms-muted-text">Loading section data…</p>
                  )}
                </div>
              </section>
            );
          })}

          {config.sharedSections.length > 0 && (
            <section className="cms-section-card" aria-labelledby="heading-shared">
              <div className="cms-section-card-header">
                <div className="cms-section-card-title-group">
                  <div>
                    <h2 id="heading-shared" className="cms-section-card-heading">
                      {config.sharedCardTitle}
                    </h2>
                    <p className="cms-section-card-subheading">{config.sharedCardSubtitle}</p>
                  </div>
                </div>
              </div>
              <div className="cms-section-card-body cms-section-card-header-actions">
                {config.sharedSections.map((section) => (
                  <Link key={section.label} to={section.to} className="cms-master-link-btn">
                    {section.label} →
                  </Link>
                ))}
              </div>
            </section>
          )}

          <div className="cms-bulk-save-bar">
            <div className="cms-save-status">
              {dirtyCount > 0 ? (
                <span className="cms-status-dirty">
                  ● <strong>{dirtyCount}</strong> section{dirtyCount > 1 ? 's' : ''} modified
                </span>
              ) : (
                <span className="cms-status-clean">✓ All sections up to date</span>
              )}
              {message && (
                <span className="cms-status-success" role="status">
                  {message}
                </span>
              )}
              {error && (
                <span className="cms-status-error" role="alert">
                  {error}
                </span>
              )}
              {!canEdit && <span className="cms-status-readonly">You have read-only access.</span>}
            </div>
            <div className="cms-save-actions">
              {config.sections.includes('templateSections') && <button type="button" className="cms-secondary" disabled={loading || readOnly || !allowAdd || !documents.templateSections} onClick={() => {
                const content = documents.templateSections.content;
                if (!content || typeof content !== 'object' || Array.isArray(content)) return;
                const sections = Array.isArray(content.sections) ? content.sections : [];
                change('templateSections', { ...content, sections: [...sections, { title: '', body: '', subsectionTitle: '', displayOrder: 1, items: [], sectionType: 'text', imageUrl: '' }] });
                requestAnimationFrame(() => document.getElementById('section-templateSections')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
              }}>＋ Add Text Section</button>}
              {config.sections.includes('templateSections') && <button type="button" className="cms-secondary" disabled={loading || readOnly || !allowAdd || !documents.templateSections} onClick={() => {
                const content = documents.templateSections.content;
                if (!content || typeof content !== 'object' || Array.isArray(content)) return;
                const sections = Array.isArray(content.sections) ? content.sections : [];
                change('templateSections', { ...content, sections: [...sections, { ...(blank(academicTemplateSection as unknown as Value) as Record<string, Value>), sectionType: 'list' }] });
                requestAnimationFrame(() => document.getElementById('section-templateSections')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
              }}>＋ Add List Section</button>}
              {dirtyCount > 0 && (
                <button type="button" className="cms-secondary" disabled={busy || uploads > 0} onClick={discard}>
                  Discard changes
                </button>
              )}
              <button
                type="button"
                className="cms-primary cms-btn-update-home"
                disabled={!canEdit || !allowEdit || dirtyCount === 0 || busy || uploads > 0}
                onClick={() => void saveAll()}
              >
                {busy ? (
                  <>
                    <span className="button-spinner" /> {config.saveBusyLabel}
                  </>
                ) : (
                  config.saveButtonLabel
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** AICTE PGDM — Page Sections */
export function AictePgdmPageEditor({ canEdit }: { canEdit: boolean }) {
  return <AcademicsPageEditor canEdit={canEdit} config={aictePageConfig} />;
}

/** AIMA PGDM — Page Sections */
export function AimaPgdmPageEditor({ canEdit }: { canEdit: boolean }) {
  return <AcademicsPageEditor canEdit={canEdit} config={aimaPageConfig} />;
}

/** Teaching Faculty — Page Sections */
export function FacultyPageEditor({ canEdit }: { canEdit: boolean }) {
  return <AcademicsPageEditor canEdit={canEdit} config={facultyPageConfig} />;
}
