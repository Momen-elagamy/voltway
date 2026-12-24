import RegisterForm from '../../components/auth/RegisterForm';
import { useUi } from '../../lib/ui/UiContext';

export default function DriverRegisterPage() {
  const { t, tf, dir, lang } = useUi();
  return <RegisterForm userType="driver" />;
}
