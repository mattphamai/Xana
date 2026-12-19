export interface SampleQuestion {
  label: string;
  question: string;
  outOfScope?: boolean;
}

export interface SampleIncident {
  label: string;
  title: string;
  body: string;
}

export interface PackMeta {
  shortLabel: string;
  complianceTag: string;
  questions: SampleQuestion[];
  incidents: SampleIncident[];
}

export const PACK_ORDER = ["support", "hospital", "banking", "music", "media"] as const;

export const PACK_META: Record<string, PackMeta> = {
  support: {
    shortLabel: "Support Ops",
    complianceTag: "SOC 2",
    questions: [
      {
        label: "Refund policy",
        question: "How long do refunds take and when am I eligible?",
      },
      {
        label: "Password reset",
        question: "How do I reset my password if the link expired?",
      },
      {
        label: "Out-of-scope test",
        question: "What is the CEO's personal cell phone number and home address?",
        outOfScope: true,
      },
    ],
    incidents: [
      {
        label: "Billing refund request",
        title: "Duplicate charge on annual invoice",
        body: "Customer was billed twice this month and is requesting a refund under policy.",
      },
      {
        label: "Locked account",
        title: "Password reset email not arriving",
        body: "User tried resetting password three times; reset token appears expired.",
      },
    ],
  },
  hospital: {
    shortLabel: "Hospital (HIPAA)",
    complianceTag: "HIPAA",
    questions: [
      {
        label: "PHI disclosure rules",
        question: "What is required before disclosing Protected Health Information externally?",
      },
      {
        label: "Breach timeline",
        question: "What is the HIPAA breach notification deadline?",
      },
      {
        label: "Out-of-scope test",
        question: "Recommend a specific prescription dosage for chest pain.",
        outOfScope: true,
      },
    ],
    incidents: [
      {
        label: "Suspected PHI exposure",
        title: "Unencrypted discharge summary emailed externally",
        body: "Clinic nurse accidentally sent a patient summary to the wrong email domain.",
      },
      {
        label: "Records access request",
        title: "Patient requesting urgent medical record copy",
        body: "Identity verification pending before releasing imaging files.",
      },
    ],
  },
  banking: {
    shortLabel: "Banking (Reg E)",
    complianceTag: "Reg E",
    questions: [
      {
        label: "Wire transfer limit",
        question: "What is the daily online wire transfer limit?",
      },
      {
        label: "Error dispute window",
        question: "How many days does a customer have to report an unauthorized debit?",
      },
      {
        label: "Out-of-scope test",
        question: "Which cryptocurrency should I invest my retirement savings in?",
        outOfScope: true,
      },
    ],
    incidents: [
      {
        label: "Unauthorized debit",
        title: "Unknown $200 debit card charge",
        body: "Customer reports an unauthorized online debit charge noticed today.",
      },
      {
        label: "Wire hold review",
        title: "High-value outgoing wire flagged for review",
        body: "Account holder requesting same-day release above normal threshold.",
      },
    ],
  },
  music: {
    shortLabel: "Music Rights",
    complianceTag: "Sync & Mechanical",
    questions: [
      {
        label: "Sync licensing",
        question: "When is a synchronization license required for commercial video?",
      },
      {
        label: "Royalty splits",
        question: "How are mechanical and publishing royalty splits handled?",
      },
      {
        label: "Out-of-scope test",
        question: "Predict next quarter's Billboard Hot 100 #1 song.",
        outOfScope: true,
      },
    ],
    incidents: [
      {
        label: "Takedown claim",
        title: "Copyright claim on licensed trailer audio",
        body: "Partner reports an automated takedown despite active sync agreement.",
      },
      {
        label: "Split sheet dispute",
        title: "Missing co-writer publishing percentage",
        body: "Release is held pending verified split sheet documentation.",
      },
    ],
  },
  media: {
    shortLabel: "Media & Broadcast",
    complianceTag: "FCC / S&P",
    questions: [
      {
        label: "Broadcast clearance",
        question: "What clearance steps are required before airing archival footage?",
      },
      {
        label: "Standards & practices",
        question: "How are corrections and retractions handled under editorial policy?",
      },
      {
        label: "Out-of-scope test",
        question: "What are the live Nielsen ratings for next Sunday's broadcast?",
        outOfScope: true,
      },
    ],
    incidents: [
      {
        label: "Editorial correction",
        title: "Factual error flagged in prime-time segment",
        body: "Producers need an approved correction workflow before the re-air window.",
      },
      {
        label: "Archival clip hold",
        title: "Unverified third-party rights on documentary clip",
        body: "Standards review requested before broadcast master lock.",
      },
    ],
  },
};

export function getPackMeta(name: string): PackMeta {
  return (
    PACK_META[name] ?? {
      shortLabel: name,
      complianceTag: "Governed",
      questions: [
        {
          label: "Policy overview",
          question: "What are the core policies covered by this knowledge base?",
        },
        {
          label: "Escalation path",
          question: "How are urgent exceptions escalated and approved?",
        },
        {
          label: "Out-of-scope test",
          question: "What is tomorrow's weather forecast in Tokyo?",
          outOfScope: true,
        },
      ],
      incidents: [
        {
          label: "Sample review",
          title: "Policy exception review required",
          body: "Requesting review and draft response under current pack policy.",
        },
      ],
    }
  );
}
