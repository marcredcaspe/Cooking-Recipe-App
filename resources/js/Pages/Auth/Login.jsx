import { Link, useForm } from '@inertiajs/react';
import Button from '@/Components/Button';
import Field from '@/Components/Field';
import PasswordInput from '@/Components/PasswordInput';
import GuestLayout from '@/Layouts/GuestLayout';
import route from '@/route';

export default function Login({ status, canResetPassword }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('login'), { onFinish: () => reset('password') });
    };

    return (
        <GuestLayout title="Sign in" intro="Welcome back! Sign in to see your saved recipes.">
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
                            autoComplete="username"
                            inputMode="email"
                            autoFocus
                        />
                    )}
                </Field>

                <Field label="Password" error={errors.password}>
                    {(a) => (
                        <PasswordInput
                            {...a}
                            name="password"
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            autoComplete="current-password"
                        />
                    )}
                </Field>

                <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex min-h-11 cursor-pointer items-center gap-2">
                        <input
                            type="checkbox"
                            name="remember"
                            checked={data.remember}
                            onChange={(e) => setData('remember', e.target.checked)}
                            className="size-5 accent-brand-600"
                        />
                        Keep me signed in
                    </label>
                    {canResetPassword && (
                        <Link href={route('password.request')} className="min-h-11 content-center rounded font-semibold text-brand-700 underline-offset-2 hover:underline">
                            Forgot password?
                        </Link>
                    )}
                </div>

                <Button type="submit" size="lg" className="w-full" loading={processing} loadingText="Signing in…">
                    Sign in
                </Button>

                <p className="text-center text-muted">
                    New here?{' '}
                    <Link href={route('register')} className="font-semibold text-brand-700 underline underline-offset-2">
                        Create an account
                    </Link>
                </p>
            </form>
        </GuestLayout>
    );
}
