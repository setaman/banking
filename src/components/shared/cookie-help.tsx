import * as React from "react";

import { Disclosure } from "@/components/shared/disclosure";

const STEPS = [
  {
    title: "Log in to DKB.",
    body: "Open banking.dkb.de in Chrome, Firefox or Edge and log in as usual.",
  },
  {
    title: "Open the developer tools.",
    body: (
      <>
        Press <kbd className="bk-kbd">F12</kbd> (or right-click and choose
        Inspect), then open the Network tab.
      </>
    ),
  },
  {
    title: "Load a page in DKB.",
    body: "Open your account overview so requests appear in the list.",
  },
  {
    title: "Copy the cookie.",
    body: "Select a request such as “accounts”, find Request Headers, and copy the whole value after “Cookie:”.",
  },
] as const;

/**
 * Step-by-step "How do I get my session cookie?" disclosure, shared by the
 * sync dialog and the Settings bank connection card.
 */
export function CookieHelp(): React.JSX.Element {
  return (
    <Disclosure summary="How do I get my session cookie?">
      <ol className="bk-ol">
        {STEPS.map((step) => (
          <li key={step.title}>
            <strong>{step.title}</strong> {step.body}
          </li>
        ))}
      </ol>
      <p className="bk-ol-foot">
        A cookie usually stays valid for a few hours. When it expires, repeat
        these steps.
      </p>
    </Disclosure>
  );
}
