// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import AboutPage from '@/app/about/page';

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

describe('AboutPage', () => {
  it('renders developer portrait, details, contact links, and structured JSON-LD', () => {
    const { container } = render(<AboutPage />);

    expect(
      screen.getByRole('heading', { name: /md faiyaj momin/i })
    ).toBeInTheDocument();
    const img = screen.getByRole('img', { name: /md faiyaj momin/i });
    expect(img).toHaveAttribute('src', '/brand/developer-faiyaj.webp');

    expect(
      screen.getByRole('link', { name: /github profile/i })
    ).toHaveAttribute('href', 'https://github.com/faiyaj-momin');
    expect(
      screen.getByRole('link', { name: /ansari036m@outlook\.com/i })
    ).toHaveAttribute('href', 'mailto:ansari036m@outlook.com');

    const jsonLdScript = container.querySelector('script[type="application/ld+json"]');
    expect(jsonLdScript?.innerHTML).toContain('Md Faiyaj Momin');
    expect(jsonLdScript?.innerHTML).toContain('AboutPage');
  });
});
