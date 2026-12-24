import RegisterForm from '../../components/auth/RegisterForm';
import { useUi } from '../../lib/ui/UiContext';

export default function OwnerRegisterPage() {
  const { t, dir, lang } = useUi();
  return <RegisterForm userType="owner" />;
}
