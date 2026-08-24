import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  FileText,
  Minus,
  Plus,
  Shirt,
  Trash2,
  Users,
  X,
} from "lucide-react";

type Member = {
  id: number;
  name: string;
  product: string;
  color: string;
  size: string;
  qty: number;
};

const products = [
  { name: "Pique Polo", price: 18.5, colors: ["Navy", "Stone", "White"] },
  { name: "Heavyweight Tee", price: 12.75, colors: ["Navy", "Heather", "White"] },
  { name: "Quarter-Zip", price: 29.25, colors: ["Navy", "Black", "Stone"] },
];
const sizes = ["XS", "S", "M", "L", "XL", "2XL"];

const initialMembers: Member[] = [
  { id: 1, name: "Maya Chen", product: "Pique Polo", color: "Navy", size: "M", qty: 1 },
  { id: 2, name: "Jordan Lee", product: "Pique Polo", color: "Navy", size: "L", qty: 1 },
  { id: 3, name: "Riley Morgan", product: "Pique Polo", color: "Navy", size: "S", qty: 1 },
  { id: 4, name: "Samir Patel", product: "Pique Polo", color: "Navy", size: "XL", qty: 1 },
];

export function TeamPersonalization() {
  const [members, setMembers] = useState<Member[]>(initialMembers);
  const [regularQty, setRegularQty] = useState(18);
  const [isPersonalizing, setIsPersonalizing] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);
  const [notice, setNotice] = useState("");

  const personalizedUnits = useMemo(() => members.reduce((sum, member) => sum + member.qty, 0), [members]);
  const totalUnits = regularQty + personalizedUnits;
  const totalValue = regularQty * products[0].price + members.reduce((sum, member) => {
    const product = products.find((item) => item.name === member.product);
    return sum + member.qty * (product?.price ?? 0);
  }, 0);

  const updateMember = (id: number, patch: Partial<Member>) => {
    setMembers((current) => current.map((member) => member.id === id ? { ...member, ...patch } : member));
  };
  const duplicateMember = (member: Member) => {
    const nextId = Math.max(...members.map((item) => item.id), 0) + 1;
    setMembers((current) => [...current, { ...member, id: nextId, name: `${member.name} copy` }]);
  };
  const addMember = () => {
    const nextId = Math.max(...members.map((item) => item.id), 0) + 1;
    setMembers((current) => [...current, { id: nextId, name: "", product: "Pique Polo", color: "Navy", size: "M", qty: 1 }]);
  };

  if (isReviewing) {
    return (
      <div className="min-h-[100dvh] bg-[#f4f1ea] text-[#17232b] p-5 sm:p-8" style={{ fontFamily: "var(--font-sans)" }}>
        <div className="mx-auto max-w-5xl">
          <button onClick={() => setIsReviewing(false)} className="mb-8 flex items-center gap-2 text-sm font-semibold text-[#657078] hover:text-[#17232b]">
            <ArrowLeft className="h-4 w-4" /> Back to order
          </button>
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div><p className="mb-2 font-mono text-[11px] uppercase tracking-[0.18em] text-[#bd5845]">Review before sending</p><h1 className="text-4xl font-bold tracking-[-0.04em]">Everything in its place.</h1></div>
            <div className="rounded-full border border-[#cad2ce] bg-[#edf3ee] px-4 py-2 text-sm font-semibold text-[#38634e]"><Check className="mr-1.5 inline h-4 w-4" /> Ready for production</div>
          </div>
          <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
            <section className="overflow-hidden rounded-2xl border border-[#d8d4cb] bg-[#fbfaf7]">
              <div className="flex items-center justify-between border-b border-[#e5e1d8] px-6 py-5"><div><h2 className="font-bold">Personalized roster</h2><p className="mt-1 text-sm text-[#657078]">{personalizedUnits} names across {members.length} team members</p></div><Users className="h-5 w-5 text-[#bd5845]" /></div>
              <div className="divide-y divide-[#e8e3d9]">
                {members.map((member) => <div key={member.id} className="flex items-center justify-between gap-4 px-6 py-4 text-sm"><div><p className="font-semibold">{member.name || "Name not entered"}</p><p className="mt-1 text-[#657078]">{member.product} · {member.color} · {member.size}</p></div><span className="font-mono text-[#657078]">×{member.qty}</span></div>)}
              </div>
              <div className="flex items-center gap-3 border-t border-[#e5e1d8] bg-[#f5f2eb] px-6 py-4 text-sm text-[#657078]"><div className="h-9 w-9 rounded-lg bg-[#d8dfda] p-2"><FileText className="h-5 w-5 text-[#38634e]" /></div><span><strong className="text-[#17232b]">northstar-mark.svg</strong> is shared across every item</span></div>
            </section>
            <aside className="rounded-2xl bg-[#172f3b] p-6 text-[#f6f2e9] shadow-xl shadow-[#17303b]/10">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#9bb6ac]">Order 00481</p><h2 className="mt-3 text-2xl font-bold tracking-[-0.03em]">Northstar Field Team</h2>
              <div className="my-7 space-y-3 border-y border-[#35505a] py-5 text-sm"><div className="flex justify-between"><span className="text-[#b7c7c0]">Regular bulk units</span><span>{regularQty}</span></div><div className="flex justify-between"><span className="text-[#b7c7c0]">Personalized units</span><span>{personalizedUnits}</span></div><div className="flex justify-between pt-2 text-base font-bold"><span>Total units</span><span>{totalUnits}</span></div></div>
              <div className="mb-6 flex items-end justify-between"><span className="text-sm text-[#b7c7c0]">Estimated total</span><strong className="text-3xl">${totalValue.toFixed(2)}</strong></div>
              <button onClick={() => { setNotice("Review saved locally — no order was submitted."); }} className="w-full rounded-xl bg-[#d96f58] px-4 py-3.5 text-sm font-bold text-white transition hover:bg-[#e47b63] focus:outline-none focus:ring-2 focus:ring-[#f3b09e] focus:ring-offset-2 focus:ring-offset-[#172f3b]">Save review</button>
              {notice && <p className="mt-4 text-center text-xs text-[#b7d3c5]">{notice}</p>}
            </aside>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[#f4f1ea] text-[#17232b]" style={{ fontFamily: "var(--font-sans)" }}>
      <header className="border-b border-[#dad7ce] bg-[#fbfaf7] px-5 py-4 sm:px-8">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4">
          <div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-lg bg-[#d96f58] text-white"><Shirt className="h-5 w-5" /></div><div><p className="text-sm font-bold tracking-tight">Loom & Line</p><p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#788187]">Wholesale desk</p></div></div>
          <div className="hidden items-center gap-7 text-xs font-semibold text-[#657078] sm:flex"><span className="text-[#17232b]">1 · Build order</span><span>2 · Review</span><span>3 · Production</span></div>
          <button className="rounded-lg border border-[#d8d4cb] px-3 py-2 text-xs font-semibold text-[#657078] transition hover:border-[#bd5845] hover:text-[#bd5845]">Save draft</button>
        </div>
      </header>
      <main className="mx-auto max-w-[1440px] px-5 py-7 sm:px-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-5"><div><div className="mb-3 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#bd5845]"><span className="h-1.5 w-1.5 rounded-full bg-[#bd5845]" /> Q3 team replenishment</div><h1 className="text-3xl font-bold tracking-[-0.04em] sm:text-4xl">Northstar Field Team</h1><p className="mt-2 text-sm text-[#657078]">Build a clean repeat order. Add names only where they’re needed.</p></div><div className="flex items-center gap-2 rounded-xl border border-[#d8d4cb] bg-[#fbfaf7] px-3 py-2.5 text-xs text-[#657078]"><div className="h-6 w-6 rounded-md bg-[#d8dfda] p-1.5"><FileText className="h-3.5 w-3.5 text-[#38634e]" /></div><span><strong className="text-[#17232b]">northstar-mark.svg</strong><br />Shared team artwork</span><Check className="ml-3 h-4 w-4 text-[#4c846a]" /></div></div>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <section className="overflow-hidden rounded-2xl border border-[#d8d4cb] bg-[#fbfaf7]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e1d8] px-5 py-4 sm:px-6"><div><h2 className="font-bold">Bulk order matrix</h2><p className="mt-1 text-xs text-[#788187]">Standard quantities and names can live in one order.</p></div><span className="rounded-full bg-[#e9eee9] px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#38634e]">Net 30</span></div>
            <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-[#f4f1ea] font-mono text-[10px] uppercase tracking-wider text-[#788187]"><tr><th className="px-5 py-3 font-medium">Product</th><th className="px-3 py-3 font-medium">Variant</th><th className="px-3 py-3 text-right font-medium">Unit</th><th className="px-5 py-3 text-right font-medium">Qty</th><th className="px-5 py-3 text-right font-medium">Line total</th></tr></thead>
              <tbody className="divide-y divide-[#e8e3d9]"><tr className="bg-[#fffdfa]"><td className="px-5 py-5"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-lg bg-[#e2e8e2]"><Shirt className="h-5 w-5 text-[#38634e]" /></div><div><p className="font-semibold">Pique Polo</p><p className="text-xs text-[#788187]">Shared logo placement</p></div></div></td><td className="px-3 py-5 text-[#657078]">Navy · mixed sizes</td><td className="px-3 py-5 text-right font-mono text-xs">$18.50</td><td className="px-5 py-5 text-right"><div className="ml-auto flex w-24 items-center justify-end gap-2 rounded-lg border border-[#d8d4cb] bg-[#f8f6f0] px-2 py-1.5"><button aria-label="Decrease regular quantity" onClick={() => setRegularQty(Math.max(0, regularQty - 1))} className="text-[#788187] hover:text-[#bd5845]"><Minus className="h-3.5 w-3.5" /></button><span className="w-7 text-center font-mono text-sm">{regularQty}</span><button aria-label="Increase regular quantity" onClick={() => setRegularQty(regularQty + 1)} className="text-[#788187] hover:text-[#bd5845]"><Plus className="h-3.5 w-3.5" /></button></div></td><td className="px-5 py-5 text-right font-mono text-sm font-semibold">${(regularQty * 18.5).toFixed(2)}</td></tr></tbody></table></div>
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-dashed border-[#cec9bd] bg-[#f8f5ee] px-5 py-5 sm:px-6"><div className="flex items-start gap-3"><div className="mt-0.5 rounded-md bg-[#d96f58] p-1.5 text-white"><Users className="h-4 w-4" /></div><div><p className="text-sm font-bold">Personalized team members</p><p className="mt-1 text-xs text-[#657078]">Names, sizes, and variants tracked per person · {personalizedUnits} units</p></div></div><button onClick={() => setIsPersonalizing(true)} className="flex items-center gap-2 rounded-lg bg-[#172f3b] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#244653] focus:outline-none focus:ring-2 focus:ring-[#d96f58] focus:ring-offset-2"><span>Edit personalization</span><ArrowRight className="h-3.5 w-3.5" /></button></div>
          </section>
          <aside className="rounded-2xl bg-[#172f3b] p-6 text-[#f6f2e9] shadow-xl shadow-[#17303b]/10"><p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#9bb6ac]">Order summary</p><div className="mt-6 space-y-4 border-b border-[#35505a] pb-6 text-sm"><div className="flex justify-between"><span className="text-[#b7c7c0]">Regular bulk</span><span>{regularQty} units</span></div><div className="flex justify-between"><span className="text-[#b7c7c0]">Personalized</span><span>{personalizedUnits} units</span></div><div className="flex justify-between text-base font-bold"><span>Total units</span><span>{totalUnits}</span></div></div><div className="flex items-end justify-between py-6"><span className="text-sm text-[#b7c7c0]">Est. order value</span><strong className="text-2xl">${totalValue.toFixed(2)}</strong></div><button onClick={() => setIsReviewing(true)} className="w-full rounded-xl bg-[#d96f58] px-4 py-3.5 text-sm font-bold text-white transition hover:bg-[#e47b63] focus:outline-none focus:ring-2 focus:ring-[#f3b09e] focus:ring-offset-2 focus:ring-offset-[#172f3b]">Review order <ArrowRight className="ml-2 inline h-4 w-4" /></button><p className="mt-4 text-center text-[11px] leading-relaxed text-[#9bb6ac]">You’ll confirm names and quantities before anything moves to production.</p></aside>
        </div>
      </main>

      {isPersonalizing && <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#17232b]/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Edit personalization"><div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-2xl bg-[#fbfaf7] shadow-2xl sm:rounded-2xl"><div className="flex items-start justify-between border-b border-[#e5e1d8] px-5 py-5 sm:px-7"><div><p className="mb-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[#bd5845]">Personalization layer</p><h2 className="text-2xl font-bold tracking-[-0.03em]">Who gets what?</h2><p className="mt-1 text-sm text-[#657078]">The logo is shared. These details are printed per person.</p></div><button aria-label="Close personalization editor" onClick={() => setIsPersonalizing(false)} className="rounded-lg p-2 text-[#788187] transition hover:bg-[#f0ece3] hover:text-[#17232b]"><X className="h-5 w-5" /></button></div>
        <div className="overflow-auto px-5 py-5 sm:px-7"><div className="mb-5 flex items-center gap-3 rounded-xl border border-[#cadfd2] bg-[#edf3ee] px-4 py-3 text-sm text-[#38634e]"><Check className="h-4 w-4 shrink-0" /><span><strong>Shared artwork locked in:</strong> northstar-mark.svg will be applied to all pieces.</span></div><div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead className="font-mono text-[10px] uppercase tracking-wider text-[#788187]"><tr><th className="w-[28%] pb-3 font-medium">Printed name</th><th className="pb-3 font-medium">Product</th><th className="pb-3 font-medium">Color</th><th className="pb-3 font-medium">Size</th><th className="pb-3 text-center font-medium">Qty</th><th className="pb-3"></th></tr></thead><tbody className="divide-y divide-[#e8e3d9]">{members.map((member) => <tr key={member.id}><td className="py-3 pr-3"><input value={member.name} onChange={(event) => updateMember(member.id, { name: event.target.value })} placeholder="Enter name" className="h-10 w-full rounded-lg border border-[#d8d4cb] bg-white px-3 text-sm outline-none transition placeholder:text-[#a6aaa8] focus:border-[#bd5845] focus:ring-2 focus:ring-[#f2c0b4]" /></td><td className="py-3 pr-3"><select value={member.product} onChange={(event) => updateMember(member.id, { product: event.target.value })} className="h-10 w-full rounded-lg border border-[#d8d4cb] bg-white px-3 text-sm outline-none focus:border-[#bd5845]">{products.map((product) => <option key={product.name}>{product.name}</option>)}</select></td><td className="py-3 pr-3"><select value={member.color} onChange={(event) => updateMember(member.id, { color: event.target.value })} className="h-10 w-full rounded-lg border border-[#d8d4cb] bg-white px-3 text-sm outline-none focus:border-[#bd5845]">{products.find((product) => product.name === member.product)?.colors.map((color) => <option key={color}>{color}</option>)}</select></td><td className="py-3 pr-3"><select value={member.size} onChange={(event) => updateMember(member.id, { size: event.target.value })} className="h-10 w-20 rounded-lg border border-[#d8d4cb] bg-white px-3 text-sm outline-none focus:border-[#bd5845]">{sizes.map((size) => <option key={size}>{size}</option>)}</select></td><td className="py-3 text-center"><input type="number" min={1} value={member.qty} onChange={(event) => updateMember(member.id, { qty: Math.max(1, Number(event.target.value) || 1) })} className="h-10 w-16 rounded-lg border border-[#d8d4cb] bg-white px-2 text-center font-mono text-sm outline-none focus:border-[#bd5845]" /></td><td className="py-3 pl-3"><div className="flex justify-end gap-1"><button aria-label="Duplicate team member" onClick={() => duplicateMember(member)} className="rounded-md p-2 text-[#788187] transition hover:bg-[#e9eee9] hover:text-[#38634e]"><Copy className="h-4 w-4" /></button><button aria-label="Remove team member" onClick={() => setMembers((current) => current.filter((item) => item.id !== member.id))} className="rounded-md p-2 text-[#788187] transition hover:bg-[#f9e8e3] hover:text-[#bd5845]"><Trash2 className="h-4 w-4" /></button></div></td></tr>)}</tbody></table></div><button onClick={addMember} className="mt-4 flex items-center gap-2 rounded-lg border border-dashed border-[#b8b6ae] px-3 py-2.5 text-xs font-bold text-[#657078] transition hover:border-[#bd5845] hover:text-[#bd5845]"><Plus className="h-4 w-4" /> Add team member</button></div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#e5e1d8] bg-[#f5f2eb] px-5 py-4 sm:px-7"><p className="text-sm text-[#657078]"><strong className="text-[#17232b]">{personalizedUnits} units</strong> · {members.length} people · shared logo applied</p><button onClick={() => setIsPersonalizing(false)} className="rounded-lg bg-[#172f3b] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#244653]">Done editing <Check className="ml-1.5 inline h-4 w-4" /></button></div></div></div>}
    </div>
  );
}

export default TeamPersonalization;