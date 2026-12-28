export declare const CONTENT_SIGNAL: string;
export declare const AI_CRAWLERS: Readonly<{ search: string[]; training: string[]; user: string[] }>;
export declare const SKILLS_INDEX_PATH: '/.well-known/agent-skills/index.json';
/** robots.txt for a public site: `*` plus the named crawlers, each with the Content-Signal line and `Allow: /`. */
export declare function robotsTxt(options: { sitemap: string; contentSignal?: string; disallow?: string[] }): string;
/** robots.txt for an account or app site behind sign-in: `User-agent: *` and `Disallow: /`. */
export declare function signInRobotsTxt(): string;
export declare function markdownPath(pathname: string): string;
export declare function linkHeader(pathname: string, options?: { skills?: boolean }): string;
export declare function wantsMarkdown(accept: string | null | undefined): boolean;
export declare function agentResponse(
  request: Request,
  options: {
    html: () => Response | Promise<Response>;
    markdown: () => Response | null | Promise<Response | null>;
    skills?: boolean;
  },
): Promise<Response>;
export declare function markdownPage(page: { title: string; description: string; body: string }): string;
export interface LlmsLink {
  title: string;
  url: string;
  note?: string;
}
export declare function llmsTxt(site: {
  name: string;
  summary: string;
  sections?: { title: string; links: LlmsLink[] }[];
}): string;
export declare function llmsFullTxt(site: {
  name: string;
  summary: string;
  pages?: { url: string; markdown: string }[];
}): string;
export declare function softwareApplicationJsonLd(app: {
  name: string;
  url: string;
  applicationCategory: string;
  operatingSystem: string | string[];
  version: string;
  offers?: Record<string, unknown>;
  description?: string;
}): Record<string, unknown>;
export declare function jsonLdScript(data: unknown): string;
export declare function skillDescription(skillMd: string): string;
export declare function agentSkillsIndex(skills: { name: string; content: string | Uint8Array }[]): Promise<{
  $schema: string;
  skills: { name: string; type: 'skill-md'; description: string; url: string; digest: string }[];
}>;
