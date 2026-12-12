import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";
import { getSettingsSafe } from "@/lib/api";
import { httpsUrl } from "@/lib/format";

export const metadata: Metadata = { title: "Contact" };
export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const settings = await getSettingsSafe();
  const links = [
    { label: "GitHub", href: httpsUrl(settings["public.github_url"]) },
    { label: "LinkedIn", href: httpsUrl(settings["public.linkedin_url"]) },
  ].filter((link): link is { label: string; href: string } => link.href !== null);

  return (
    <div className="max-w-xl">
      <h1 className="text-3xl font-semibold tracking-tight">Contact</h1>
      <p className="mt-3 text-muted">
        Have a question, an opportunity or just want to say hello? Send me a message using the form below.
        {links.length > 0 && " You can also find me here:"}
      </p>
      {links.length > 0 && (
        <ul className="mt-3 flex gap-5 text-sm">
          {links.map((link) => (
            <li key={link.label}>
              <a href={link.href} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-8">
        <ContactForm />
      </div>
    </div>
  );
}
