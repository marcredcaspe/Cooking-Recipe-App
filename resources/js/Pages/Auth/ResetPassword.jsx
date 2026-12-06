import { useForm } from '@inertiajs/react';
import Button from '@/Components/Button';
import Field from '@/Components/Field';
import PasswordInput from '@/Components/PasswordInput';
import GuestLayout from '@/Layouts/GuestLayout';
import route from '@/route';

export default function ResetPassword({ token, email }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        token,
        email: email ?? '',
        password: '',
        password_confirmation: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('password.store'), { onFinish: () => reset('password', 'password_confirmation') });
    };

    return (
        <GuestLayout title="Choose a new password" intro="At least 8 characters, with letters and numbers.">
            <form onSubmit={submit} noValidate className="space-y-5">
                <Field label="E-mail address" error={errors.email}>
                    {(a) => (
                        <input {...a} type="email" name="email" value={data.email} onChange={(e) => setData('email', e.target.value)} className="input" autoComplete="username" />
                    )}
                </Field>

                <Field label="New password" error={errors.password}>
                    {(a) => (
                        <PasswordInput {...a} name="password" value={data.password} onChange={(e) => setData('password', e.target.value)} autoComplete="new-password" autoFocus />
                    )}
                </Field>

                <Field label="Type the new password again" error={errors.password_confirmation}>
                    {(a) => (
                        <PasswordInput
                            {...a}
                            name="password_confirmation"
                            value={data.password_confirmation}
                            onChange={(e) => setData('password_confirmation', e.target.value)}
                            autoComplete="new-password"
                        />
                    )}
                </Field>

                <Button type="submit" size="lg" className="w-full" loading={processing} loadingText="Saving…">
                    Save new password
                </Button>
            </form>
        </GuestLayout>
    );
}
