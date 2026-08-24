import { useListAdminOrders, useUpdateOrderStatus, type Order, type OrderItem } from '@workspace/api-client-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Badge, Button } from '@/components/ui';
import { format } from 'date-fns';
import { useQueryClient } from '@tanstack/react-query';
import { getListAdminOrdersQueryKey, OrderStatusUpdateStatus } from '@workspace/api-client-react';
import { Fragment, useState } from 'react';
import { ChevronDown, ChevronUp, ImageIcon, Users } from 'lucide-react';

function FulfillmentItemDetails({ order }: { order: Order }) {
  const items = order.items ?? [];
  const artwork = items.reduce<Array<{ productId: number; productName: string; name: string }>>((all, item) => {
    if (!item.artworkName || all.some(entry => entry.productId === item.productId && entry.name === item.artworkName)) return all;
    return [...all, { productId: item.productId, productName: item.productName, name: item.artworkName }];
  }, []);

  return (
    <div className="border-t bg-zinc-50 px-5 py-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-mono uppercase tracking-widest text-zinc-500">Production-ready items</h3>
        <span className="text-xs text-zinc-500">{items.reduce((sum, item) => sum + item.quantity, 0)} total units</span>
      </div>
      {artwork.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {artwork.map(entry => <div key={`${entry.productId}-${entry.name}`} className="flex items-center gap-2 border bg-white px-3 py-2 text-xs"><ImageIcon className="w-3.5 h-3.5 text-zinc-500" /><span><strong>Shared artwork · {entry.productName}:</strong> {entry.name}</span></div>)}
        </div>
      )}
      <div className="grid gap-2">
        {items.map((item: OrderItem) => item.teamMember ? (
          <div key={item.id} className="grid grid-cols-1 lg:grid-cols-[1.1fr_1fr_1fr_80px] gap-3 border-l-4 border-l-emerald-500 border bg-white p-3 text-sm">
            <div><Badge variant="outline" className="mb-1 rounded-none border-emerald-500 text-emerald-700 text-[10px] uppercase"><Users className="mr-1 w-3 h-3" /> Personalized</Badge><p className="font-medium">{item.productName}</p><p className="text-xs text-zinc-500">{item.variantLabel || 'Variant pending'}</p></div>
            <div><p className="text-[10px] uppercase font-mono text-zinc-400">Member</p><p className="font-medium">{item.teamMember.memberName}</p></div>
            <div><p className="text-[10px] uppercase font-mono text-zinc-400">Printed name</p><p className="font-mono font-medium">{item.teamMember.printedName}</p></div>
            <div className="lg:text-right"><p className="text-[10px] uppercase font-mono text-zinc-400">Qty</p><p className="font-mono font-medium">{item.quantity}</p></div>
          </div>
        ) : <div key={item.id} className="flex items-center justify-between border bg-white px-3 py-2 text-sm"><span><span className="font-medium">{item.productName}</span><span className="text-zinc-500"> · {item.variantLabel || 'Standard'}</span></span><span className="font-mono">Bulk qty {item.quantity}</span></div>)}
      </div>
      {items.length === 0 && <p className="text-sm text-zinc-500">No item details are available for this order.</p>}
    </div>
  );
}

export default function AdminOrders() {
  const { data: orders, isLoading } = useListAdminOrders();
  const updateStatus = useUpdateOrderStatus();
  const queryClient = useQueryClient();
  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);

  const handleStatusChange = (orderId: string, status: OrderStatusUpdateStatus, step: number) => {
    updateStatus.mutate({ orderId, data: { status, fulfillmentStep: step } }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListAdminOrdersQueryKey() }),
    });
  };

  if (isLoading) return <div className="animate-pulse">Loading orders...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Order Fulfillment</h1>
        <p className="text-muted-foreground mt-1">Manage processing and review production-ready B2B personalization.</p>
      </div>
      <div className="bg-card border shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order ID</TableHead><TableHead>Date</TableHead><TableHead>Customer</TableHead><TableHead>Type</TableHead><TableHead className="text-right">Total</TableHead><TableHead>Fulfillment Stage</TableHead><TableHead>Quick Action</TableHead><TableHead>Items</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders?.map((order) => (
              <Fragment key={order.id}>
                <TableRow key={order.id}>
                  <TableCell className="font-mono text-xs">#{order.id.toString().padStart(6, '0')}</TableCell>
                  <TableCell className="text-sm font-mono">{format(new Date(order.createdAt), 'MMM d, yyyy')}</TableCell>
                  <TableCell>{order.type === 'b2b' ? order.b2bCompanyName : order.customerName}</TableCell>
                  <TableCell><Badge variant="outline" className={`rounded-none font-mono text-[10px] uppercase ${order.type === 'b2b' ? 'border-blue-500 text-blue-600' : 'border-emerald-500 text-emerald-600'}`}>{order.type}</Badge></TableCell>
                  <TableCell className="text-right font-mono">${order.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</TableCell>
                  <TableCell><div className="w-full max-w-[150px]"><div className="flex justify-between text-[10px] uppercase font-mono mb-1 text-muted-foreground"><span>{order.status}</span><span>{order.fulfillmentStep}/4</span></div><div className="flex h-1.5 w-full bg-muted overflow-hidden"><div className={`h-full ${order.status === 'delivered' ? 'bg-emerald-500' : 'bg-primary'}`} style={{ width: `${(order.fulfillmentStep / 4) * 100}%` }} /></div></div></TableCell>
                  <TableCell>
                    {order.fulfillmentStep === 1 && <Button size="sm" variant="outline" className="rounded-none text-xs h-7" onClick={() => handleStatusChange(order.id.toString(), OrderStatusUpdateStatus.production, 2)}>Start Production</Button>}
                    {order.fulfillmentStep === 2 && <Button size="sm" variant="outline" className="rounded-none text-xs h-7" onClick={() => handleStatusChange(order.id.toString(), OrderStatusUpdateStatus.shipped, 3)}>Mark Shipped</Button>}
                    {order.fulfillmentStep === 3 && <Button size="sm" variant="outline" className="rounded-none text-xs h-7" onClick={() => handleStatusChange(order.id.toString(), OrderStatusUpdateStatus.delivered, 4)}>Mark Delivered</Button>}
                    {order.fulfillmentStep === 4 && <span className="text-xs text-muted-foreground font-mono">COMPLETED</span>}
                  </TableCell>
                  <TableCell><Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => setExpandedOrderId(expandedOrderId === order.id ? null : order.id)}>{expandedOrderId === order.id ? <><ChevronUp className="mr-1 w-3.5 h-3.5" /> Hide</> : <><ChevronDown className="mr-1 w-3.5 h-3.5" /> Review</>}</Button></TableCell>
                </TableRow>
                {expandedOrderId === order.id && <TableRow key={`${order.id}-detail`} className="hover:bg-transparent"><TableCell colSpan={8} className="p-0"><FulfillmentItemDetails order={order} /></TableCell></TableRow>}
              </Fragment>
            ))}
            {orders?.length === 0 && <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">No orders found.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}