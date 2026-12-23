import { useUi } from '../lib/ui/UiContext';

export default function Footer() {
  const { t, dir } = useUi();
  return (
    <footer className="vw-customer-footer" dir={dir}>
      <div>&copy; {new Date().getFullYear()} VoltWay. {t('footer.rights')}</div>
    </footer>
  );
}
