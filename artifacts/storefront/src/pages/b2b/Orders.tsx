import { useListB2BOrders, type Order, type OrderItem } from '@workspace/api-client-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Badge, Button } from '@/components/ui';
import { format } from 'date-fns';
import { Fragment, useState } from 'react';
import { ChevronDown, ChevronUp, ImageIcon, Users } from 'lucide-react';

function OrderProductionDetails({ order }: { order: Order }) {
  const items = order.items ?? [];
  const artwork = items.reduce<Array<{ productId: number; productName: string; name: string }>>((all, item) => {
    if (!item.artworkName || all.some(entry => entry.productId === item.productId && entry.name === item.artworkName)) return all;
    return [...all, { productId: item.productId, productName: item.productName, name: item.artworkName }];
  }, []);

  return (
    <div className="border-t border-zinc-200 bg-zinc-50 px-5 py-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-mono uppercase tracking-widest text-zinc-500">Production detail</h3>
        <span className="text-xs text-zinc-500">{items.reduce((sum, item) => sum + item.quantity, 0)} total units</span>
      </div>
      {artwork.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {artwork.map(entry => (
            <div key={`${entry.productId}-${entry.name}`} className="flex items-center gap-2 border bg-white px-3 py-2 text-xs">
              <ImageIcon className="w-3.5 h-3.5 text-zinc-500" />
              <span><strong>{entry.productName}:</strong> {entry.name}</span>
            </div>
          ))}
        </div>
      )}
      <div className="grid gap-2">
        {items.map((item: OrderItem) => item.teamMember ? (
          <div key={item.id} className="grid grid-cols-1 md:grid-cols-[1.15fr_1fr_1fr_80px] gap-3 border border-emerald-200 bg-white p-3 text-sm">
            <div>
              <Badge variant="outline" className="mb-1 rounded-none border-emerald-500 text-emerald-700 text-[10px] uppercase"><Users className="mr-1 w-3 h-3" /> Personalized</Badge>
              <p className="font-medium">{item.productName}</p>
              <p className="text-xs text-zinc-500">{item.variantLabel || 'Variant pending'}</p>
            </div>
            <div><p className="text-[10px] uppercase font-mono text-zinc-400">Team member</p><p className="font-medium">{item.teamMember.memberName}</p></div>
            <div><p className="text-[10px] uppercase font-mono text-zinc-400">Print exactly</p><p className="font-mono font-medium">{item.teamMember.printedName}</p></div>
            <div className="md:text-right"><p className="text-[10px] uppercase font-mono text-zinc-400">Quantity</p><p className="font-mono font-medium">{item.quantity}</p></div>
          </div>
        ) : (
          <div key={item.id} className="flex items-center justify-between border bg-white px-3 py-2 text-sm">
            <span><span className="font-medium">{item.productName}</span><span className="text-zinc-500"> · {item.variantLabel || 'Standard'}</span></span>
            <span className="font-mono">Bulk qty {item.quantity}</span>
          </div>
        ))}
      </div>
      {items.length === 0 && <p className="text-sm text-zinc-500">No item details are available for this order.</p>}
    </div>
  );
}

export default function B2BOrders() {
  const { data: orders, isLoading } = useListB2BOrders();
  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);

  if (isLoading) return <div className="animate-pulse">Loading orders...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-serif tracking-tight">Purchase History</h1>
        <p className="text-muted-foreground mt-1">Track your wholesale orders, personalization, and production status.</p>
      </div>
      <div className="bg-card border shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>PO Number</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead>Terms</TableHead>
              <TableHead>Production Status</TableHead>
              <TableHead className="w-[120px]">Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders?.map((order) => (
              <Fragment key={order.id}>
                <TableRow key={order.id}>
                  <TableCell className="font-mono font-medium">#{order.id.toString().padStart(6, '0')}</TableCell>
                  <TableCell className="text-sm font-mono text-muted-foreground">{format(new Date(order.createdAt), 'MMM d, yyyy')}</TableCell>
                  <TableCell className="text-right font-mono font-medium">${order.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</TableCell>
                  <TableCell><Badge variant="outline" className="rounded-none font-mono text-[10px] uppercase">{order.paymentTerms}</Badge></TableCell>
                  <TableCell>
                    <div className="w-full max-w-[200px]">
                      <div className="flex justify-between text-[10px] uppercase font-mono mb-1 text-zinc-600"><span>{order.status}</span><span>{order.fulfillmentStep}/4</span></div>
                      <div className="flex h-2 w-full bg-zinc-100 overflow-hidden border"><div className={`h-full ${order.status === 'delivered' ? 'bg-emerald-500' : 'bg-zinc-800'}`} style={{ width: `${(order.fulfillmentStep / 4) * 100}%` }} /></div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => setExpandedOrderId(expandedOrderId === order.id ? null : order.id)}>
                      {expandedOrderId === order.id ? <><ChevronUp className="mr-1 w-3.5 h-3.5" /> Hide</> : <><ChevronDown className="mr-1 w-3.5 h-3.5" /> Review</>}
                    </Button>
                  </TableCell>
                </TableRow>
                {expandedOrderId === order.id && (
                  <TableRow key={`${order.id}-detail`} className="hover:bg-transparent">
                    <TableCell colSpan={6} className="p-0"><OrderProductionDetails order={order} /></TableCell>
                  </TableRow>
                )}
              </Fragment>
            ))}
            {orders?.length === 0 && <TableRow><TableCell colSpan={6} className="text-center py-12 text-muted-foreground">No orders found.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}