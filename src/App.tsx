import React, { useEffect, useMemo, useState } from "react";
import { Package, ClipboardList, Truck, BarChart3, Layers, DollarSign, AlertTriangle, ChevronDown, ChevronUp, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// --- Helper components ---
function SectionCard({ title, icon, children }: { title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card className="rounded-2xl shadow-sm border border-dashed">
      <CardHeader className="flex flex-row items-center gap-2 py-4">
        {icon}
        <CardTitle className="text-lg font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent className="pb-6">{children}</CardContent>
    </Card>
  );
}

// Vendor autocomplete with debounce + suggestion dropdown (z-index)
export type Vendor = { name: string; address?: string; bank?: string; email?: string; phone?: string };
function VendorAutocomplete({ value, onChange, suggestions }: { value: string; onChange: (v: string) => void; suggestions: Vendor[] }) {
  const [query, setQuery] = useState(value || "");
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<Vendor[]>([]);

  // keep internal input in sync with external value
  useEffect(() => { setQuery(value || ""); }, [value]);

  // debounce search when query >= 3 chars
  useEffect(() => {
    const t = setTimeout(() => {
      if (query.trim().length >= 3) {
        const q = query.trim().toLowerCase();
        const f = suggestions.filter(v => v.name.toLowerCase().includes(q)).slice(0, 8);
        setList(f);
        setOpen(f.length > 0);
      } else {
        setList([]);
        setOpen(false);
      }
      onChange(query);
    }, 300);
    return () => clearTimeout(t);
  }, [query, suggestions, onChange]);

  const best = list[0]?.name || "";
  const prefix = query;
  const completion = best.toLowerCase().startsWith(prefix.toLowerCase()) ? best.slice(prefix.length) : "";

  return (
    <div className="relative">
      {/* typeahead mask */}
      <div className="pointer-events-none absolute inset-0 flex items-center px-3 text-slate-400/60">
        <span className="invisible">{prefix}</span>
        <span>{completion}</span>
      </div>
      <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g., ABC Metals" className="relative bg-transparent"/>
      {open && (
        <div className="absolute z-50 left-0 right-0 mt-1 rounded-xl border bg-white shadow-lg overflow-hidden">
          {list.map((v, idx) => (
            <button
              key={idx}
              type="button"
              className="w-full text-left px-3 py-2 hover:bg-slate-50"
              onClick={() => { setQuery(v.name); setOpen(false); onChange(v.name); }}
            >
              <div className="text-sm font-medium">{v.name}</div>
              {(v.address || v.bank) && (
                <div className="text-xs text-slate-500 truncate">{v.address ?? ""}{v.address && v.bank ? " • " : ""}{v.bank ?? ""}</div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// SKU master types and select component
export type SKU = { id: string; description?: string; category: 'RAW' | 'FINISHED'; unit?: string; active?: boolean };
function SKUSelect({ skus, value, onChange, placeholder, filter }: { skus: SKU[]; value?: string; onChange: (v: string) => void; placeholder?: string; filter?: 'RAW' | 'FINISHED' }) {
  const items = useMemo(() => skus.filter(s => !filter || s.category === filter), [skus, filter]);
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger><SelectValue placeholder={placeholder || 'Select SKU'} /></SelectTrigger>
      <SelectContent>
        {items.map(s => (
          <SelectItem key={s.id} value={s.id}>{s.id}{s.description ? ` — ${s.description}` : ''}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function SparkBars({ data, height = 40, formatValue }: { data: number[]; height?: number; formatValue?: (v: number) => string }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const max = Math.max(...data, 1);
  const BAR_W = 8; // Tailwind w-2 = 0.5rem = 8px
  const GAP = 4;   // Tailwind gap-1 = 0.25rem = 4px
  return (
    <div className="relative flex items-end gap-1 h-full" style={{ minHeight: height }} onMouseLeave={() => setHovered(null)}>
      {data.map((v, i) => (
        <div
          key={i}
          className="w-2 rounded-sm bg-black/90 transition-opacity"
          style={{
            height: `${Math.max(6, Math.round((v / max) * height))}px`,
            opacity: hovered === null || hovered === i ? 1 : 0.25,
          }}
          onMouseEnter={() => setHovered(i)}
          title={formatValue ? formatValue(v) : String(v)}
          aria-label={`bar-${i}`}
        />
      ))}
      {hovered !== null && (
        <div
          className="absolute -top-6 text-[10px] px-1.5 py-0.5 rounded bg-black text-white shadow pointer-events-none"
          style={{ left: hovered * (BAR_W + GAP) }}
        >
          {formatValue ? formatValue(data[hovered]) : data[hovered]}
        </div>
      )}
    </div>
  );
}

function MetricCard({
  title,
  primary,
  secondary,
  unitPrimary,
  unitSecondary,
  series,
  direction,
  valueFormatter,
}: {
  title: string;
  primary: string;
  secondary?: string;
  unitPrimary?: string;
  unitSecondary?: string;
  series: number[];
  direction?: "up" | "down" | "flat";
  valueFormatter?: (v: number) => string;
}) {
  const delta = useMemo(() => {
    if (!series || series.length < 2) return 0;
    const first = series[0];
    const last = series[series.length - 1];
    if (first === 0) return 0;
    return ((last - first) / Math.abs(first)) * 100;
  }, [series]);

  const isUp = (direction === "up") || (direction === undefined && delta >= 0);
  const isFlat = Math.abs(delta) < 0.1;

  return (
    <Card className="rounded-2xl border-dashed">
      <CardContent className="p-4">
        <div className="text-xs text-slate-500 mb-1">{title}</div>
        <div className="flex items-end justify-between gap-3">
          <div>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-semibold">{primary}</p>
              {unitPrimary && <span className="text-sm text-slate-500">{unitPrimary}</span>}
            </div>
            {secondary && (
              <p className="text-sm text-slate-500">{secondary} {unitSecondary ?? ""}</p>
            )}
            <div className={`mt-2 text-xs ${isFlat ? "text-slate-500" : isUp ? "text-emerald-600" : "text-red-600"}`}>
              {isFlat ? "±0%" : `${isUp ? "+" : ""}${delta.toFixed(1)}%`}
            </div>
          </div>
          <div className="h-14"><SparkBars data={series} height={56} formatValue={valueFormatter} /></div>
        </div>
      </CardContent>
    </Card>
  );
}

const sampleLayersRaw = [
  { id: "L-101", date: "2025-07-01", qty: 120, remaining: 80, cost: 5.2 },
  { id: "L-102", date: "2025-07-15", qty: 200, remaining: 200, cost: 5.4 },
];
const sampleLayersFinished = [
  { id: "LF-210", date: "2025-08-02", qty: 150, remaining: 90, cost: 12.73 },
  { id: "LF-211", date: "2025-08-06", qty: 200, remaining: 200, cost: 12.91 },
];

// Quick dashboard mock series per period
const seriesByPeriod = {
  days: {
    raw: [280, 279, 281, 281, 282, 281, 280],
    finished: [285, 286, 287, 288, 289, 289, 290],
    shrink: [55, 56, 57, 58, 60, 61, 62.4],
    cogs: [2100, 2115, 2120, 2126, 2122, 2120, 2114.9],
  },
  weeks: {
    raw: [275, 278, 280, 283, 281, 282, 280],
    finished: [260, 270, 275, 285, 288, 289, 290],
    shrink: [40, 45, 48, 55, 58, 60, 62.4],
    cogs: [1800, 1900, 2000, 2050, 2100, 2120, 2114.9],
  },
  months: {
    raw: [250, 260, 270, 275, 278, 279, 280],
    finished: [200, 230, 250, 265, 275, 285, 290],
    shrink: [20, 30, 40, 48, 55, 60, 62.4],
    cogs: [1200, 1500, 1700, 1900, 2050, 2120, 2114.9],
  },
} as const;

// Mock vendors repository (centralized)
const MOCK_VENDORS: Vendor[] = [
  { name: "ABC Metals LLC", address: "123 Industrial Ave, Austin, TX", bank: "Chase • ****-1234", email: "ap@abcmetals.com", phone: "+1 512 555 0101" },
  { name: "GasketCo Supplies", address: "910 Gasket Rd, Chicago, IL", bank: "BoA • ****-8745", email: "billing@gasketco.com", phone: "+1 312 555 0144" },
  { name: "Premier Rubber", address: "77 Harbor St, Long Beach, CA", bank: "Wells • ****-4412" },
  { name: "Silicone Works", address: "8 Tech Park, Reno, NV" },
  { name: "MetalSource Inc.", address: "4 Forge Blvd, Detroit, MI" },
  { name: "Gasket & Seals Partners", address: "55 Supply Way, Phoenix, AZ" },
];

// Mock SKU repository (centralized)
const MOCK_SKUS: SKU[] = [
  { id: 'SKU-001', description: 'GAX-12', category: 'RAW', unit: 'unit' },
  { id: 'SKU-002', description: 'GAX-16', category: 'RAW', unit: 'unit' },
  { id: 'P-001', description: 'Gasket P-001', category: 'FINISHED', unit: 'unit' },
  { id: 'P-002', description: 'Gasket P-002', category: 'FINISHED', unit: 'unit' },
];

// Simple formatters for tooltips
const fmtInt = (n: number) => n.toLocaleString('en-US');
const fmtMoney = (n: number) => `$ ${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function InventoryWireframes() {
  const [tab, setTab] = useState("receiving");
  const [period, setPeriod] = useState<"days" | "weeks" | "months">("days");
  const [dashOpen, setDashOpen] = useState(true);
  const [vendors, setVendors] = useState<Vendor[]>(MOCK_VENDORS);
  const [vendorValue, setVendorValue] = useState("");
  const [vendorsOpen, setVendorsOpen] = useState(false);
  const [skus, setSkus] = useState<SKU[]>(MOCK_SKUS);
  const [skusOpen, setSkusOpen] = useState(false);
  const [receivingSku, setReceivingSku] = useState("");
  const [woRawSku, setWoRawSku] = useState("");
  const [woFinishedSku, setWoFinishedSku] = useState("");
  const [dispatchSku, setDispatchSku] = useState("");

  const series = seriesByPeriod[period];
  const selectedReceivingSku = useMemo(() => skus.find(s => s.id === receivingSku), [skus, receivingSku]);

  return (
    <div className="min-h-screen w-full bg-white text-slate-900">
      {/* Topbar */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur border-b">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-xl bg-slate-900 text-white grid place-items-center">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-slate-500 leading-none">Premier Gaskets</p>
              <h1 className="text-base font-semibold">Wireframes — Inventory (MVP) with FIFO</h1>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-2">
            <Badge variant="secondary" className="rounded-full">MVP</Badge>
          </div>
        </div>
      </header>

      {/* Quick Dashboard (sticky, collapsible) */}
      <div className="sticky top-14 z-20 bg-white/95 backdrop-blur border-b">
        <div className="max-w-6xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-slate-600"/>
              <span className="text-sm font-medium">Dashboard quick view</span>
            </div>
            <div className="flex items-center gap-2">
              <Select value={period} onValueChange={(v) => setPeriod(v as any)}>
                <SelectTrigger className="h-8 w-[140px] rounded-xl">
                  <SelectValue placeholder="Period" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="days">Last 7 days</SelectItem>
                  <SelectItem value="weeks">Last 7 weeks</SelectItem>
                  <SelectItem value="months">Last 7 months</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" className="h-8 rounded-xl px-3" onClick={() => setDashOpen(!dashOpen)}>
                {dashOpen ? (<span className="flex items-center gap-1"><ChevronUp className="h-4 w-4"/>Collapse</span>) : (<span className="flex items-center gap-1"><ChevronDown className="h-4 w-4"/>Expand</span>)}
              </Button>
            </div>
          </div>

          {dashOpen && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-3">
              <MetricCard title="Raw (qty / value)" primary="280" unitPrimary="units" secondary="$ 1,486.00" series={series.raw} valueFormatter={fmtInt} />
              <MetricCard title="Finished (qty / value)" primary="290" unitPrimary="units" secondary="$ 3,712.40" series={series.finished} valueFormatter={fmtInt} />
              <MetricCard title="Shrinkage (period value)" primary="$ 62.40" series={series.shrink} valueFormatter={fmtMoney} />
              <MetricCard title="COGS (period)" primary="$ 2,114.90" series={series.cogs} direction="down" valueFormatter={fmtMoney} />
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <main className="max-w-6xl mx-auto px-4 py-6">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="grid grid-cols-4 w-full rounded-2xl">
            <TabsTrigger value="receiving" className="gap-2"><Package className="h-4 w-4"/>Receiving</TabsTrigger>
            <TabsTrigger value="wo" className="gap-2"><ClipboardList className="h-4 w-4"/>Work Order</TabsTrigger>
            <TabsTrigger value="dispatch" className="gap-2"><Truck className="h-4 w-4"/>Dispatch/COGS</TabsTrigger>
            <TabsTrigger value="dashboard" className="gap-2"><BarChart3 className="h-4 w-4"/>Last Movements</TabsTrigger>
          </TabsList>

          {/* --- Screen A: Receiving --- */}
          <TabsContent value="receiving" className="mt-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 space-y-4">
                <SectionCard title="Receiving Form" icon={<Package className="h-5 w-5 text-slate-500"/>}>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <Label>Vendor</Label>
                      <VendorAutocomplete value={vendorValue} onChange={setVendorValue} suggestions={vendors} />
                    </div>
                    <div>
                      <Label>Date</Label>
                      <Input type="date"/>
                    </div>
                    <div>
                      <Label>SKU</Label>
                      <SKUSelect skus={skus} value={receivingSku} onChange={setReceivingSku} placeholder="Select SKU" />
                    </div>
                    <div>
                      <Label>Category</Label>
                      <Input value={selectedReceivingSku ? (selectedReceivingSku.category === 'RAW' ? 'Raw' : 'Finished') : ''} placeholder="Auto from SKU" readOnly/>
                    </div>
                    <div>
                      <Label>Quantity</Label>
                      <Input type="number" placeholder="0"/>
                    </div>
                    <div>
                      <Label>Unit cost</Label>
                      <Input type="number" step="0.01" placeholder="0.00"/>
                    </div>
                    <div>
                      <Label>Packing slip (No.)</Label>
                      <Input placeholder="PS-2025-0001"/>
                    </div>
                    <div className="flex items-end gap-2">
                      <Checkbox id="damaged"/>
                      <Label htmlFor="damaged"> Damaged?</Label>
                    </div>
                    <div className="md:col-span-2">
                      <Label>Notes</Label>
                      <Textarea placeholder="Inspection notes"/>
                    </div>
                    <div className="md:col-span-2 flex gap-2">
                      <Button className="rounded-xl">Approve & add to inventory</Button>
                      <Button variant="outline" className="rounded-xl">Return to vendor</Button>
                    </div>
                  </div>
                </SectionCard>

                <SectionCard title="Recent RAW layers (FIFO)" icon={<Layers className="h-5 w-5 text-slate-500"/>}>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Layer ID</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Initial qty</TableHead>
                        <TableHead>Remaining qty</TableHead>
                        <TableHead>Unit cost</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sampleLayersRaw.map((l) => (
                        <TableRow key={l.id}>
                          <TableCell>{l.id}</TableCell>
                          <TableCell>{l.date}</TableCell>
                          <TableCell>{l.qty}</TableCell>
                          <TableCell>{l.remaining}</TableCell>
                          <TableCell>$ {l.cost.toFixed(2)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </SectionCard>
              </div>

              <div className="space-y-4">
                <SectionCard title="Pending receipts" icon={<Package className="h-5 w-5 text-slate-500"/>}>
                  <div className="space-y-2">
                    <div className="p-3 rounded-xl border border-dashed">
                      <div className="flex items-center justify-between">
                        <div className="text-sm">PS-2025-0007 — SKU-001</div>
                        <Badge>Draft</Badge>
                      </div>
                      <p className="text-xs text-slate-500">Vendor: ABC Metals • 120 units • $5.20</p>
                    </div>
                    <div className="p-3 rounded-xl border border-dashed">
                      <div className="flex items-center justify-between">
                        <div className="text-sm">PS-2025-0008 — SKU-002</div>
                        <Badge variant="secondary">Pending</Badge>
                      </div>
                      <p className="text-xs text-slate-500">Vendor: GasketCo • 200 units • $5.40</p>
                    </div>
                  </div>
                </SectionCard>

                <SectionCard title="Quick menu" icon={<Building2 className="h-5 w-5 text-slate-500"/>}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm text-slate-600">Manage master data</div>
                    <div className="flex gap-2">
                      <Button size="sm" className="rounded-xl" onClick={() => setVendorsOpen(true)}>Open Vendors</Button>
                      <Button size="sm" variant="outline" className="rounded-xl" onClick={() => setSkusOpen(true)}>Open SKUs</Button>
                    </div>
                  </div>
                </SectionCard>
                <Dialog open={vendorsOpen} onOpenChange={setVendorsOpen}>
                  <DialogContent className="max-w-3xl">
                    <DialogHeader>
                      <DialogTitle>Vendors</DialogTitle>
                    </DialogHeader>
                    <VendorManager items={vendors} onChange={setVendors} />
                  </DialogContent>
                </Dialog>
                <Dialog open={skusOpen} onOpenChange={setSkusOpen}>
                  <DialogContent className="max-w-3xl">
                    <DialogHeader>
                      <DialogTitle>SKUs</DialogTitle>
                    </DialogHeader>
                    <SKUManager items={skus} onChange={setSkus} />
                  </DialogContent>
                </Dialog>

                <SectionCard title="Acceptance rules (visual)" icon={<AlertTriangle className="h-5 w-5 text-amber-500"/>}>
                  <ul className="text-sm list-disc pl-5 space-y-1 text-slate-600">
                    <li><b>Quantity</b> and <b>unit cost</b> are required to approve.</li>
                    <li>Damaged items → <b>return</b> (do not enter inventory).</li>
                    <li>Dashboard updates after approval.</li>
                  </ul>
                </SectionCard>
              </div>
            </div>
          </TabsContent>

          {/* --- Screen B: Work Order --- */}
          <TabsContent value="wo" className="mt-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 space-y-4">
                <SectionCard title="Work Order — Finalization" icon={<ClipboardList className="h-5 w-5 text-slate-500"/>}>
                  <div className="flex items-center gap-3 mb-4">
                    <Badge>WO-00425</Badge>
                    <Badge variant="secondary">OPEN</Badge>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="md:col-span-2">
                      <Label className="text-xs text-slate-500">1) Raw material consumption</Label>
                      <div className="rounded-2xl border border-dashed p-3">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>SKU (Raw)</TableHead>
                              <TableHead>Quantity</TableHead>
                              <TableHead>Notes</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            <TableRow>
                              <TableCell>
                                <SKUSelect skus={skus} filter="RAW" value={woRawSku} onChange={setWoRawSku} placeholder="Select Raw SKU" />
                              </TableCell>
                              <TableCell><Input type="number" placeholder="0"/></TableCell>
                              <TableCell><Input placeholder="e.g., Coil A"/></TableCell>
                            </TableRow>
                          </TableBody>
                        </Table>
                        <div className="pt-2"><Button variant="outline" size="sm" className="rounded-xl">+ Add row</Button></div>
                      </div>
                    </div>

                    <div>
                      <Label className="text-xs text-slate-500">2) Waste</Label>
                      <div className="rounded-2xl border border-dashed p-3 space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <Input placeholder="Waste qty" type="number"/>
                          <Input placeholder="Reason (e.g., cutting)"/>
                        </div>
                        <p className="text-xs text-slate-500">Waste value will be calculated via FIFO from the consumed layers.</p>
                      </div>
                    </div>

                    <div>
                      <Label className="text-xs text-slate-500">3) Finished goods output</Label>
                      <div className="rounded-2xl border border-dashed p-3 grid grid-cols-2 gap-2">
                        <div>
                          <Label>SKU (Finished)</Label>
                          <SKUSelect skus={skus} filter="FINISHED" value={woFinishedSku} onChange={setWoFinishedSku} placeholder="Select Finished SKU" />
                        </div>
                        <div>
                          <Label>Produced quantity</Label>
                          <Input type="number" placeholder="0"/>
                        </div>
                      </div>
                    </div>

                    <div className="md:col-span-2 flex items-center gap-2">
                      <Button className="rounded-xl">Finalize WO</Button>
                      <Button variant="outline" className="rounded-xl">Save draft</Button>
                    </div>
                  </div>
                </SectionCard>

                <SectionCard title="Impact summary (after finalize)" icon={<DollarSign className="h-5 w-5 text-slate-500"/>}>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="rounded-2xl border border-dashed p-3">
                      <p className="text-xs text-slate-500">Raw ↓</p>
                      <p className="text-2xl font-semibold">-180 units</p>
                    </div>
                    <div className="rounded-2xl border border-dashed p-3">
                      <p className="text-xs text-slate-500">Shrinkage ↑</p>
                      <p className="text-2xl font-semibold">+12 units</p>
                    </div>
                    <div className="rounded-2xl border border-dashed p-3">
                      <p className="text-xs text-slate-500">Finished ↑</p>
                      <p className="text-2xl font-semibold">+150 units</p>
                    </div>
                  </div>
                  <Separator className="my-4"/>
                  <div>
                    <p className="text-sm font-medium mb-2">FIFO breakdown (RM consumption)</p>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Layer</TableHead>
                          <TableHead>Qty</TableHead>
                          <TableHead>Unit cost</TableHead>
                          <TableHead>Value</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {sampleLayersRaw.map((l, i) => (
                          <TableRow key={l.id}>
                            <TableCell>{l.id}</TableCell>
                            <TableCell>{i === 0 ? 80 : 100}</TableCell>
                            <TableCell>$ {l.cost.toFixed(2)}</TableCell>
                            <TableCell>$ {(((i === 0 ? 80 : 100) * l.cost)).toFixed(2)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </SectionCard>
              </div>

              <div className="space-y-4">
                <SectionCard title="RAW layers (balance)" icon={<Layers className="h-5 w-5 text-slate-500"/>}>
                  <ScrollArea className="h-56">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Layer</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead>Remaining</TableHead>
                          <TableHead>Cost</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {sampleLayersRaw.map((l) => (
                          <TableRow key={l.id}>
                            <TableCell>{l.id}</TableCell>
                            <TableCell>{l.date}</TableCell>
                            <TableCell>{l.remaining}</TableCell>
                            <TableCell>$ {l.cost.toFixed(2)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                </SectionCard>

                <SectionCard title="Validation notes" icon={<AlertTriangle className="h-5 w-5 text-amber-500"/>}>
                  <ul className="text-sm list-disc pl-5 space-y-1 text-slate-600">
                    <li>No negative balance in Raw or Finished.</li>
                    <li>Total consumption = production + waste (WO consistency).</li>
                    <li>Finished is created as a new layer with the WO-calculated unit cost.</li>
                  </ul>
                </SectionCard>
              </div>
            </div>
          </TabsContent>

          {/* --- Screen C: Dispatch / Sale --- */}
          <TabsContent value="dispatch" className="mt-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 space-y-4">
                <SectionCard title="Dispatch/Sale" icon={<Truck className="h-5 w-5 text-slate-500"/>}>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <Label>Order/Document</Label>
                      <Input placeholder="SO-000987"/>
                    </div>
                    <div>
                      <Label>SKU (Finished)</Label>
                      <SKUSelect skus={skus} filter="FINISHED" value={dispatchSku} onChange={setDispatchSku} placeholder="Select" />
                    </div>
                    <div>
                      <Label>Quantity</Label>
                      <Input type="number" placeholder="0"/>
                    </div>
                    <div className="md:col-span-3 flex gap-2">
                      <Button className="rounded-xl">Dispatch/Sell</Button>
                      <Button variant="outline" className="rounded-xl">Invoice WO</Button>
                    </div>
                  </div>
                </SectionCard>

                <SectionCard title="COGS (FIFO) — Layers consumed" icon={<DollarSign className="h-5 w-5 text-slate-500"/>}>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Layer</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Qty</TableHead>
                        <TableHead>Unit cost</TableHead>
                        <TableHead>Value</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sampleLayersFinished.map((l, i) => (
                        <TableRow key={l.id}>
                          <TableCell>{l.id}</TableCell>
                          <TableCell>{l.date}</TableCell>
                          <TableCell>{i === 0 ? 90 : 60}</TableCell>
                          <TableCell>$ {l.cost.toFixed(2)}</TableCell>
                          <TableCell>$ {(((i === 0 ? 90 : 60) * l.cost)).toFixed(2)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </SectionCard>
              </div>

              <div className="space-y-4">
                <SectionCard title="FINISHED layers (balance)" icon={<Layers className="h-5 w-5 text-slate-500"/>}>
                  <ScrollArea className="h-56">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Layer</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead>Remaining</TableHead>
                          <TableHead>Cost</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {sampleLayersFinished.map((l) => (
                          <TableRow key={l.id}>
                            <TableCell>{l.id}</TableCell>
                            <TableCell>{l.date}</TableCell>
                            <TableCell>{l.remaining}</TableCell>
                            <TableCell>$ {l.cost.toFixed(2)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                </SectionCard>

                <SectionCard title="Acceptance rules (visual)" icon={<AlertTriangle className="h-5 w-5 text-amber-500"/>}>
                  <ul className="text-sm list-disc pl-5 space-y-1 text-slate-600">
                    <li>COGS only upon dispatch/sale.</li>
                    <li>Decrease Finished by FIFO; no negative balances.</li>
                    <li>Record the document (order/invoice) in the movement log.</li>
                  </ul>
                </SectionCard>
              </div>
            </div>
          </TabsContent>

          {/* --- Screen D: Dashboard --- */}
          <TabsContent value="dashboard" className="mt-6">
            <div className="space-y-4">
              <Card className="rounded-2xl border-dashed">
                <CardHeader className="py-4">
                  <CardTitle className="text-lg">Last Movements</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <Input placeholder="Filter by SKU"/>
                    <Input placeholder="Filter by WO"/>
                    <Select>
                      <SelectTrigger><SelectValue placeholder="Movement type"/></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="RECEIVE">RECEIVE</SelectItem>
                        <SelectItem value="ISSUE">ISSUE</SelectItem>
                        <SelectItem value="WASTE">WASTE</SelectItem>
                        <SelectItem value="PRODUCE">PRODUCE</SelectItem>
                        <SelectItem value="COGS">COGS</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input type="date"/>
                  </div>

                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date/Time</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>SKU</TableHead>
                        <TableHead>Qty</TableHead>
                        <TableHead>Value</TableHead>
                        <TableHead>Ref</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <TableRow>
                        <TableCell>2025-08-06 10:22</TableCell>
                        <TableCell><Badge variant="secondary">PRODUCE</Badge></TableCell>
                        <TableCell>P-001</TableCell>
                        <TableCell>+150</TableCell>
                        <TableCell>$ 1,909.50</TableCell>
                        <TableCell>WO-00425</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell>2025-08-06 10:21</TableCell>
                        <TableCell><Badge variant="secondary">WASTE</Badge></TableCell>
                        <TableCell>SKU-001</TableCell>
                        <TableCell>-12</TableCell>
                        <TableCell>$ 62.40</TableCell>
                        <TableCell>WO-00425</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell>2025-08-06 10:20</TableCell>
                        <TableCell><Badge variant="secondary">ISSUE</Badge></TableCell>
                        <TableCell>SKU-001</TableCell>
                        <TableCell>-180</TableCell>
                        <TableCell>$ 936.00</TableCell>
                        <TableCell>WO-00425</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell>2025-08-02 16:14</TableCell>
                        <TableCell><Badge variant="secondary">COGS</Badge></TableCell>
                        <TableCell>P-001</TableCell>
                        <TableCell>-90</TableCell>
                        <TableCell>$ 1,145.70</TableCell>
                        <TableCell>SO-000981</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        
        </Tabs>
      </main>
    </div>
  );
}

// --- Vendors manager (master data) ---
// --- SKU manager (master data) ---
function SKUManager({ items, onChange }: { items: SKU[]; onChange: (items: SKU[]) => void }) {
  const [openForm, setOpenForm] = useState(false);
  const [form, setForm] = useState<SKU>({ id: "", category: 'RAW' });

  function addSKU() {
    if (!form.id.trim()) return;
    onChange([...items, form]);
    setForm({ id: "", category: 'RAW' });
    setOpenForm(false);
  }

  const label = (c: 'RAW' | 'FINISHED') => (c === 'RAW' ? 'Raw' : 'Finished');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-sm text-slate-600">Centralized SKU master data</div>
        <Button size="sm" className="rounded-xl" onClick={() => setOpenForm(v => !v)}>{openForm ? 'Close' : 'Add SKU'}</Button>
      </div>

      {openForm && (
        <div className="rounded-2xl border border-dashed p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-1">
            <Label>SKU Code</Label>
            <Input value={form.id} onChange={e => setForm({ ...form, id: e.target.value })} placeholder="e.g., SKU-003 or P-003"/>
          </div>
          <div className="md:col-span-1">
            <Label>Category</Label>
            <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v as 'RAW' | 'FINISHED' })}>
              <SelectTrigger><SelectValue placeholder="Select category"/></SelectTrigger>
              <SelectContent>
                <SelectItem value="RAW">Raw</SelectItem>
                <SelectItem value="FINISHED">Finished</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="md:col-span-1">
            <Label>Unit</Label>
            <Input value={form.unit ?? ''} onChange={e => setForm({ ...form, unit: e.target.value })} placeholder="unit, kg, m, etc."/>
          </div>
          <div className="md:col-span-3">
            <Label>Description</Label>
            <Input value={form.description ?? ''} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Optional description"/>
          </div>
          <div className="md:col-span-3 flex gap-2">
            <Button className="rounded-xl" onClick={addSKU}>Save</Button>
            <Button variant="outline" className="rounded-xl" onClick={() => { setForm({ id: '', category: 'RAW' }); setOpenForm(false); }}>Cancel</Button>
          </div>
        </div>
      )}

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Code</TableHead>
            <TableHead>Description</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Unit</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((s, i) => (
            <TableRow key={`${s.id}-${i}`}>
              <TableCell className="font-medium">{s.id}</TableCell>
              <TableCell>{s.description ?? '-'}</TableCell>
              <TableCell>{label(s.category)}</TableCell>
              <TableCell>{s.unit ?? '-'}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function VendorManager({ items, onChange }: { items: Vendor[]; onChange: (items: Vendor[]) => void }) {
  const [openForm, setOpenForm] = useState(false);
  const [form, setForm] = useState<Vendor>({ name: "" });

  function addVendor() {
    if (!form.name.trim()) return;
    onChange([...items, form]);
    setForm({ name: "" });
    setOpenForm(false);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-sm text-slate-600">Centralized vendor master data</div>
        <Button size="sm" className="rounded-xl" onClick={() => setOpenForm(v => !v)}>{openForm ? 'Close' : 'Add Vendor'}</Button>
      </div>

      {openForm && (
        <div className="rounded-2xl border border-dashed p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <Label>Name</Label>
            <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g., ABC Metals LLC" />
          </div>
          <div>
            <Label>Email</Label>
            <Input value={form.email ?? ''} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="ap@vendor.com" />
          </div>
          <div>
            <Label>Phone</Label>
            <Input value={form.phone ?? ''} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="+1 (555) 000-0000" />
          </div>
          <div className="md:col-span-2">
            <Label>Address</Label>
            <Input value={form.address ?? ''} onChange={e => setForm({ ...form, address: e.target.value })} placeholder="Street, City, State" />
          </div>
          <div className="md:col-span-2">
            <Label>Bank account</Label>
            <Input value={form.bank ?? ''} onChange={e => setForm({ ...form, bank: e.target.value })} placeholder="Bank • ****-1234" />
          </div>
          <div className="md:col-span-2 flex gap-2">
            <Button className="rounded-xl" onClick={addVendor}>Save</Button>
            <Button variant="outline" className="rounded-xl" onClick={() => { setForm({ name: '' }); setOpenForm(false); }}>Cancel</Button>
          </div>
        </div>
      )}

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Address</TableHead>
            <TableHead>Bank</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Phone</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((v, i) => (
            <TableRow key={`${v.name}-${i}`}>
              <TableCell className="font-medium">{v.name}</TableCell>
              <TableCell>{v.address ?? '-'}</TableCell>
              <TableCell>{v.bank ?? '-'}</TableCell>
              <TableCell>{v.email ?? '-'}</TableCell>
              <TableCell>{v.phone ?? '-'}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
