export function themeHead(): string;
export function addTheme(html: string): string;
export function calmTheme(): { name: string; transformIndexHtml: { order: 'post'; handler: (html: string) => string } };
