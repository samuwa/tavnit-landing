import type { Metadata } from "next";
import Link from "next/link";
import LegalDocument, { LegalSection } from "@/components/LegalDocument";
import { legalSchema } from "@/lib/schema";
import { SUPPORT_EMAIL } from "@/lib/site";
import { languageAlternates } from "@/lib/locale";

const DESCRIPTION =
  "How Tavnit handles the documents and data you send through the platform: what we collect, how access is controlled, and the choices you have.";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: DESCRIPTION,
  alternates: {
    canonical: "/privacy",
    languages: languageAlternates("/privacy", "/es/privacidad"),
  },
  openGraph: {
    type: "website",
    url: "/privacy",
    title: "Privacy Policy | Tavnit",
    description: DESCRIPTION,
    siteName: "Tavnit",
    locale: "en_US",
    alternateLocale: ["es_PA"],
    images: ["/opengraph-image"],
  },
};

export default function PrivacyPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(legalSchema("Privacy Policy", "/privacy", DESCRIPTION)),
        }}
      />
      <LegalDocument
        alternatePath="/es/privacidad"
        title="Privacy Policy"
        lastUpdated="2026-11-09"
        intro={
          <>
            This policy explains what data Tavnit collects, how it is used, and the
            controls you have over it. It covers the marketing site at tavnit.io, the
            interactive demo at demo.tavnit.io, and the Tavnit application. For anything not answered here, contact{" "}
            <Link href={`mailto:${SUPPORT_EMAIL}`} className="text-accent hover:underline">
              {SUPPORT_EMAIL}
            </Link>
            .
          </>
        }
      >
        <LegalSection heading="What Tavnit does with your documents">
          <p>
            Tavnit is a document pipeline. You define a flow describing the fields you want,
            send a document to it, and receive structured data back. Along the way the
            platform can clean and enrich the results, split combined PDFs, route documents
            to the right flow, pause for human review, store results, and hand data to an AI
            browser agent to act on.
          </p>
          <p>
            Every one of those steps operates on the content of the documents you send. That
            content is processed to produce the output you asked for, and to operate the
            features your organisation has configured — nothing else.
          </p>
        </LegalSection>

        <LegalSection heading="What we collect">
          <p>
            <strong className="text-fg-2">Account information.</strong> Your name, email
            address, organisation, and the credentials used to sign in.
          </p>
          <p>
            <strong className="text-fg-2">Document content.</strong> The files you upload,
            email to a flow address, or send through the API, together with the structured
            data extracted from them. Documents such as invoices, contracts, receipts,
            resumes and customs paperwork routinely contain personal data, so we treat all
            document content as sensitive by default.
          </p>
          <p>
            <strong className="text-fg-2">Processing records.</strong> Runs, credit
            consumption, review decisions, and the append-only audit trail that
            Human-in-the-Loop review produces — which records who viewed, edited, approved
            or rejected each run.
          </p>
          <p>
            <strong className="text-fg-2">Technical data.</strong> Standard log data
            generated when you use the site or the application, error reports from the
            application (see below), and — only if you accept the cookie banner — usage
            analytics on the marketing site and demo.
          </p>
        </LegalSection>

        <LegalSection heading="Processing by third-party providers">
          <p>
            Extraction, optical character recognition, enrichment and browser automation are
            performed with the help of third-party service providers. This means document
            content is transmitted to those providers in order to be processed, under
            contractual terms that restrict them to processing it on our behalf.
          </p>
          <p>
            We do not publish the identity of individual providers here, because that list
            changes as the platform evolves. If you need to review our current
            subprocessors — for example to complete a vendor assessment or a data protection
            impact assessment — request the list from{" "}
            <Link href={`mailto:${SUPPORT_EMAIL}`} className="text-accent hover:underline">
              {SUPPORT_EMAIL}
            </Link>{" "}
            and we will provide it.
          </p>
          <p>
            If you process regulated, confidential or otherwise high-risk documents, contact
            us before sending them so we can confirm in writing whether our current
            arrangements meet your requirements.
          </p>
        </LegalSection>

        <LegalSection heading="How we use your data">
          <ul className="list-disc pl-5 space-y-1.5">
            <li>Run the extraction, cleaning, splitting, routing, review and agent workflows you configure</li>
            <li>Store results in Buckets and deliver them by API, webhook or email as you direct</li>
            <li>Operate Human-in-the-Loop review and maintain its audit trail</li>
            <li>Meter credit usage and process billing</li>
            <li>Provide support, and detect and prevent abuse or security incidents</li>
          </ul>
          <p>
            We do not sell your data. We do not use the content of your documents for
            advertising.
          </p>
        </LegalSection>

        <LegalSection heading="Your data, your control">
          <p>
            You own the documents you send and the data extracted from them. You grant us
            only the licence needed to process, store and deliver that content in order to
            run the service for you.
          </p>
          <p>
            Where your documents contain personal data about other people, you remain
            responsible for that data and for having a lawful basis to process it. In that
            arrangement you are the controller and we act on your instructions.
          </p>
          <p>
            Extracted results and Bucket data remain available to your organisation until you
            delete them or close your account. Audit trail entries are append-only by design,
            so they cannot be edited after the fact — that is what makes them useful as a
            record.
          </p>
        </LegalSection>

        <LegalSection heading="Where your data goes when you tell it to">
          <p>
            Several Tavnit features send data outward at your instruction. A webhook posts
            results to an endpoint you specify. An email output sends them to an address you
            choose. An AI browser agent visits a URL you provide and interacts with that
            site. The MCP connector lets an AI assistant you have authorised query your flows
            and Buckets.
          </p>
          <p>
            In each case you are choosing the destination, and that destination is outside our
            control. Review those configurations before sending sensitive data through them.
          </p>
        </LegalSection>

        <LegalSection heading="AI apps and the MCP connector">
          <p>
            Tavnit can be connected to AI apps (Claude, ChatGPT, Cursor and other apps
            that speak the Model Context Protocol) through the Tavnit MCP connector. The
            connector lets the app read and change the configuration of your organisation
            &mdash; flows, cleaners, buckets, agents, pipelines and the rest &mdash; and read
            processing results, on your behalf and within the permissions of your role.
            It never runs processing by itself.
          </p>
          <p>
            <strong className="text-fg-2">What the AI app receives.</strong> Only the
            results of the tools the app calls: the configuration and data you ask it to
            read, including the contents of buckets and the output of runs when you ask
            for them. Those results can contain the personal data your documents carry,
            so what the app then does with them is governed by that app&rsquo;s own
            privacy policy, not by this one. Review it before connecting.
          </p>
          <p>
            <strong className="text-fg-2">What Tavnit stores about a connection.</strong>{" "}
            When you approve an app we record which app you approved, which of your
            organisations it may act in, and when; every tool call that changes
            configuration is written to your organisation&rsquo;s audit log under your
            name, like a change made in the web app. The app signs in with OAuth 2.1:
            you authenticate on Tavnit, choose the organisation, and the app receives
            short-lived tokens that it refreshes itself. Your Tavnit password is never
            shared with the app, and the app never receives your API key.
          </p>
          <p>
            <strong className="text-fg-2">What we do not do.</strong> We do not use the
            tool calls, prompts or results of a connected AI app to train models, and we
            do not share them with anyone other than the app you connected. Connector
            traffic is metered and logged only for operation, support and abuse
            prevention, like any other use of the platform.
          </p>
          <p>
            <strong className="text-fg-2">Your control.</strong> Connected apps are
            listed on the Integrations page of the Tavnit app, where you can revoke any of
            them at once; revoking an app invalidates its tokens immediately. Removing
            the connector inside the AI app ends the connection the same way. The
            connector is documented at{" "}
            <Link href="/docs/mcp-connector" className="text-accent hover:underline">
              tavnit.io/docs/mcp-connector
            </Link>
            .
          </p>
        </LegalSection>

        <LegalSection heading="Access control and security">
          <p>
            Access to the application requires authentication. API access requires a secret
            key, and the MCP connector uses OAuth 2.1: an AI app is granted access only after
            you sign in and approve it, with short-lived tokens the app refreshes itself. The
            API key is a credential that grants access to your organisation&rsquo;s data;
            rotate it at any time if you believe it has been exposed. Revoke an AI app from
            the Integrations page at any time, which cuts its access immediately.
          </p>
          <p>
            Within an organisation, Owner, Admin and Member roles determine what each person
            can do. Buckets add a second layer on top of that: each bucket is either visible
            to the whole organisation or private to its owner and explicitly granted users,
            and each user can be granted Viewer or Editor access to a specific bucket
            independently of their organisation role.
          </p>
          <p>
            These controls only work if you use them. Review role assignments and bucket
            access when people join or leave your team.
          </p>
        </LegalSection>

        <LegalSection heading="Your rights">
          <p>
            Depending on where you live, you may have the right to access, correct, export or
            delete your personal data, to object to or restrict how it is processed, and to
            complain to a data protection authority. We do not sell personal data.
          </p>
          <p>
            To exercise any of these, email{" "}
            <Link href={`mailto:${SUPPORT_EMAIL}`} className="text-accent hover:underline">
              {SUPPORT_EMAIL}
            </Link>
            . If your request concerns personal data inside a document that another
            organisation sent through Tavnit, we will direct you to that organisation, since
            they control that data rather than us.
          </p>
        </LegalSection>

        <LegalSection heading="Cookies and analytics">
          <p>
            <strong className="text-fg-2">Marketing site and demo</strong> (tavnit.io,
            demo.tavnit.io). We use Google Analytics 4 to learn which pages, use cases and
            demo steps people find useful. It runs only after you accept the cookie banner.
            If you decline, or don&rsquo;t answer, Google Analytics sets no cookies and
            stores no identifier; we only receive aggregate, cookieless signals that cannot
            be tied to you. When you accept, Google sets first-party cookies (<code>_ga</code>,
            <code>_ga_*</code>, up to 2 years) holding a random identifier, and we receive
            the pages you view, the buttons you click, the demo steps you complete, your
            approximate location derived from a truncated IP address, and device and
            browser type. Google processes this on our behalf as a service provider under
            Google&rsquo;s data processing terms. We have disabled Google Signals and
            advertising features, do not share the data with Google for its own purposes,
            and keep event-level data for 14 months.
          </p>
          <p>
            <strong className="text-fg-2">Our ads.</strong> We advertise Tavnit on Google
            Search. If you reach tavnit.io by clicking one of our ads, the click identifier
            Google adds to the link (<code>gclid</code>, <code>gbraid</code> or{" "}
            <code>wbraid</code>) and the campaign tags in it are kept in your browser for 90
            days, in a first-party cookie and in local storage, so they are still there if
            you confirm your email in another tab or come back later. That cookie is only
            used to attribute a demo request or a free-tool download to the ad click. It is
            not used for remarketing or personalised ads, and we do not set Google&rsquo;s
            advertising cookies. If you then request a demo, or sign in to download a result
            from one of our free tools, the click identifier is stored with that request or
            download so we can tell Google Ads which ads led to meetings and sign-ups. Our
            Google Ads account is linked to Google Analytics only to count those requests
            and downloads.
          </p>
          <p>
            You can change your mind at any time via <em>Cookie settings</em> in the footer
            of tavnit.io or the demo. You can also block Google Analytics everywhere with
            Google&rsquo;s{" "}
            <Link
              href="https://tools.google.com/dlpage/gaoptout"
              className="text-accent hover:underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              opt-out browser add-on
            </Link>
            .
          </p>
          <p>
            <strong className="text-fg-2">The application</strong> (app.tavnit.io). The
            application uses only the cookies and local storage required to sign you in,
            keep you signed in and remember your current organisation. It does not use
            analytics cookies. It does send error reports to Sentry, an error-monitoring
            service, when something goes wrong: these contain the technical details of the
            error together with your user and organisation identifiers so we can reproduce
            and fix it. They never contain your API key or document content.
          </p>
        </LegalSection>

        <LegalSection heading="Changes to this policy">
          <p>
            We will update this policy as the platform changes and will revise the date at the
            top. Where a change materially affects how your data is handled, we will tell
            account holders rather than relying on you to notice.
          </p>
        </LegalSection>

        <LegalSection heading="Contact">
          <p>
            Questions about this policy, your data, or our current subprocessors:{" "}
            <Link href={`mailto:${SUPPORT_EMAIL}`} className="text-accent hover:underline">
              {SUPPORT_EMAIL}
            </Link>
            . See also our{" "}
            <Link href="/terms" className="text-accent hover:underline">
              Terms of Service
            </Link>
            .
          </p>
        </LegalSection>
      </LegalDocument>
    </>
  );
}
