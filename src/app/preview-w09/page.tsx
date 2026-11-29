import { Inbox, SearchX } from "lucide-react";

import { CategoryIcon, CategoryMarker } from "@/components/shared/category-marker";
import { Delta } from "@/components/shared/delta";
import { EmptyState } from "@/components/shared/empty-state";
import { CompareRows, Meter } from "@/components/shared/meter";
import { Money, ProseMoney } from "@/components/shared/money";
import { PageHeader, SectionHeading } from "@/components/shared/page-header";
import { Panel, PanelFill } from "@/components/shared/panel";
import { Button } from "@/components/ui/button";
import { computeChange } from "@/lib/stats/change-indicator";

const cats = ["Groceries","Rent","Bills","Shopping","Dining","Transport","Entertainment","Healthcare","Travel","Subscriptions","Other","Income"];
const mk = (c: number, p: number, k: "amount" | "rate" = "amount", g: "up" | "down" = "up") =>
  computeChange({ current: c, previous: p, kind: k, goodWhen: g, vsLabel: "vs Oct" });

export default function Page(): React.JSX.Element {
  return (
    <div className="bk-content p-6">
      <PageHeader title="Preview" description="One sentence of context for the page." actions={<Button variant="outline">Sync now</Button>} />
      <SectionHeading title="Section" meta="Jun to Nov 2026" />
      <div className="mb-4 grid grid-cols-2 gap-4">
        <Panel title="Panel" meta="12 items" description="Sub line"><p className="text-sm">Body text</p></Panel>
        <Panel title="Fill panel" meta="meta" fill><PanelFill><div className="size-full bg-panel-alt" /></PanelFill></Panel>
      </div>
      <Panel title="Money" className="mb-4">
        <div className="flex flex-col gap-2">
          <div className="text-stat font-display font-semibold"><Money value={4263.89} format="signed" frac tone="income" /> <Money value={-3167.05} format="signed" frac /> <Money value={1096.84} frac tone="net" /></div>
          <div className="bg-hero p-4 text-hero font-display font-bold leading-none"><Money value={24198.4} frac tone="hero" /></div>
          <div className="text-sm"><Money value={-12.5} /> | <Money value={1234.5} format="signed" /> | <Money value={37877.3} format="whole" /> | <Money value={37877.3} format="approx" /> | <Money value={5} tone="muted" /></div>
          <p className="text-base">You spent <ProseMoney value={-3167.05} /> and kept <ProseMoney value={1096.84} whole />.</p>
        </div>
      </Panel>
      <Panel title="Delta" className="mb-4">
        <div className="grid grid-cols-5 gap-4">
          <Delta change={mk(4263.89, 4208)} />
          <Delta change={mk(3167, 3183, "amount", "down")} />
          <Delta change={mk(100, 90, "rate")} />
          <Delta change={mk(100, 100)} />
          <Delta change={mk(1, 1, "amount")} />
          <Delta change={mk(2000, 50)} />
          <Delta change={mk(2000, 2400, "amount", "down")} />
          <Delta change={null} />
          <div className="bg-hero p-2"><Delta variant="hero" change={mk(25294, 24198)} /></div>
        </div>
      </Panel>
      <Panel title="Categories" className="mb-4">
        <div className="flex flex-wrap gap-4 text-sm">
          {cats.map((c) => (<span key={c} className="flex items-center gap-2"><CategoryMarker category={c} />{c}</span>))}
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          {cats.map((c) => (<CategoryIcon key={c} category={c} />))}
        </div>
      </Panel>
      <Panel title="Meter and compare" className="mb-4">
        <div className="flex flex-col gap-3">
          <Meter label="Sync" value={50} valueText="Account 1 of 2" />
          <Meter label="p" value={80} tone="positive" /><Meter label="n" value={30} tone="negative" /><Meter label="s" value={60} tone="neutral" />
          <CompareRows rows={[{label:"Today",value:8.1,valueText:"8,1 months"},{label:"Baseline",value:8.1,valueText:"8,1 months"},{label:"With scenario",value:10.4,valueText:"10,4 months",emphasis:"focus"}]} />
        </div>
      </Panel>
      <div className="grid grid-cols-2 gap-4">
        <Panel title="Transactions" meta="0 results"><EmptyState level="panel" icon={SearchX} title="No transactions match" description="Try widening the period or clearing a filter." action={<Button variant="outline" size="sm">Clear all filters</Button>} /></Panel>
        <Panel title="Quiet" fill><EmptyState level="panel" centered icon={Inbox} title="Not enough history" description="Needs three complete months." /></Panel>
      </div>
      <EmptyState level="page" icon={Inbox} title="Connect your bank" description="Link an account to see your balance, spending and trends." action={<Button>Connect your bank</Button>} />
    </div>
  );
}
