import { LegalPage, legalPageMetadata } from '../LegalPage';

export const generateMetadata = () => legalPageMetadata('terms-and-conditions');

export default function Page() {
  return <LegalPage slug="terms-and-conditions" />;
}
