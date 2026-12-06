import { Link, useForm } from '@inertiajs/react';
import Button from '@/Components/Button';
import Field from '@/Components/Field';
import Icon from '@/Components/Icon';
import PasswordInput from '@/Components/PasswordInput';
import GuestLayout from '@/Layouts/GuestLayout';
import route from '@/route';

/** Live checklist so people know the password rules before they submit. */
function PasswordRules({ value }) {
    const rules = [
        ['At least 8 characters', value.length >= 8],
        ['Contains a letter', /\p{L}/u.test(value)],
        ['Contains a number', /\d/.test(value)],
    ];

    return (
        <ul className="mt-2 space-y-1 text-sm" aria-label="Password requirements">
            {rules.map(([label, ok]) => (
                <li key={label} className={`flex items-center gap-1.5 ${ok ? 'text-leaf-700' : 'text-muted'}`}>
                    <Icon name={ok ? 'check' : 'info'} className="size-4" />
                    {label}
                    <span className="sr-only">{ok ? '(met)' : '(not met yet)'}</span>
                </li>
            ))}
        </ul>
    );
}

export default function Register() {
    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('register'), { onFinish: () => reset('password', 'password_confirmation') });
    };

    const mismatch = data.password_confirmation && data.password !== data.password_confirmation;

    return (
        <GuestLayout title="Create your account" intro="Save favourites and share your own recipes. It is free.">
            <form onSubmit={submit} noValidate className="space-y-5">
                <Field label="Your name" required error={errors.name}>
                    {(a) => (
                        <input {...a} name="name" value={data.name} onChange={(e) => setData('name', e.target.value)} className="input" autoComplete="name" maxLength={50} autoFocus />
                    )}
                </Field>

                <Field label="E-mail address" required error={errors.email}>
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
                            maxLength={100}
                        />
                    )}
                </Field>

                <Field label="Password" required error={errors.password}>
                    {(a) => (
                        <>
                            <PasswordInput {...a} name="password" value={data.password} onChange={(e) => setData('password', e.target.value)} autoComplete="new-password" />
                            <PasswordRules value={data.password} />
                        </>
                    )}
                </Field>

                <Field label="Type the password again" required error={errors.password_confirmation || (mismatch ? 'The passwords do not match yet.' : undefined)}>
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

                <Button type="submit" size="lg" className="w-full" loading={processing} loadingText="Creating account…">
                    Create account
                </Button>

                <p className="text-center text-muted">
                    Already have an account?{' '}
                    <Link href={route('login')} className="font-semibold text-brand-700 underline underline-offset-2">
                        Sign in
                    </Link>
                </p>
            </form>
        </GuestLayout>
    );
}
