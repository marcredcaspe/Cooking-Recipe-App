import { Link, useForm } from '@inertiajs/react';
import Button from '@/Components/Button';
import Field from '@/Components/Field';
import GuestLayout from '@/Layouts/GuestLayout';
import route from '@/route';

export default function ForgotPassword({ status }) {
    const { data, setData, post, processing, errors } = useForm({ email: '' });

    const submit = (e) => {
        e.preventDefault();
        post(route('password.email'));
    };

    return (
        <GuestLayout title="Reset your password" intro="Enter your e-mail and we will send you a link to choose a new password.">
            {status && (
                <p role="status" className="mb-4 rounded-lg bg-leaf-50 p-3 text-sm font-medium text-leaf-700">
                    {status}
                </p>
            )}

            <form onSubmit={submit} noValidate className="space-y-5">
                <Field label="E-mail address" error={errors.email}>
                    {(a) => (
                        <input
                            {...a}
                            type="email"
                            name="email"
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            className="input"
                            autoComplete="email"
                            inputMode="email"
                            autoFocus
                        />
                    )}
                </Field>

                <Button type="submit" size="lg" className="w-full" loading={processing} loadingText="Sending…">
                    Send reset link
                </Button>

                <p className="text-center">
                    <Link href={route('login')} className="font-semibold text-brand-700 underline underline-offset-2">
                        Back to sign in
                    </Link>
                </p>
            </form>
        </GuestLayout>
    );
}
