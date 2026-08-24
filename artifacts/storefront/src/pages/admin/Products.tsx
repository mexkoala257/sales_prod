import { useState } from 'react';
import { useListAdminProducts, useSyncProductToShopify, useImportFromShopify, getListAdminProductsQueryKey } from '@workspace/api-client-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Badge, Button, Input } from '@/components/ui';
import { Link } from 'wouter';
import { Plus, Edit, RefreshCw, Download, Search, Settings, AlertCircle, Copy } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

export default function AdminProducts() {
  const { data: products, isLoading } = useListAdminProducts();
  const syncProduct = useSyncProductToShopify();
  const importProducts = useImportFromShopify();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');

  const handleSync = (productId: string) => {
    syncProduct.mutate({ productId }, {
      onSuccess: (res) => {
        toast({ title: "Sync Complete", description: res.message });
        queryClient.invalidateQueries({ queryKey: getListAdminProductsQueryKey() });
      },
      onError: (err: any) => {
        toast({ title: "Sync Failed", description: err.message || "An error occurred", variant: "destructive" });
      }
    });
  };

  const handleImport = () => {
    importProducts.mutate(undefined, {
      onSuccess: (res) => {
        toast({ title: "Import Complete", description: res.message });
        queryClient.invalidateQueries({ queryKey: getListAdminProductsQueryKey() });
      },
      onError: (err: any) => {
        toast({ title: "Import Failed", description: err.message || "An error occurred", variant: "destructive" });
      },
    });
  };

  const filtered = products?.filter(p => p.name.toLowerCase().includes(search.toLowerCase()) || p.variants?.some(v => v.sku.toLowerCase().includes(search.toLowerCase())));

  if (isLoading) return (
    <div className="space-y-6">
      <div className="flex justify-between items-center pb-4 border-b">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Product Catalog</h1>
          <p className="text-muted-foreground mt-1">Manage physical inventory and B2B/B2C distribution.</p>
        </div>
      </div>
      <div className="h-64 flex items-center justify-center border-2 border-dashed bg-muted/10">
        <span className="font-mono text-sm uppercase tracking-widest text-muted-foreground animate-pulse">Loading Catalog...</span>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 max-w-full overflow-hidden">
      <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-4 pb-4 border-b-2 border-primary/20">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Product Catalog</h1>
          <p className="text-muted-foreground mt-1">Manage physical inventory and distribution channels.</p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button variant="outline" onClick={handleImport} disabled={importProducts.isPending} className="font-mono text-xs uppercase h-10 border-2 rounded-none">
            <Download className={`w-4 h-4 mr-2 ${importProducts.isPending ? 'animate-pulse' : ''}`} />
            {importProducts.isPending ? 'Importing…' : 'Pull Shopify'}
          </Button>
          <Link href="/admin/products/new" className="inline-flex items-center justify-center whitespace-nowrap text-sm font-bold uppercase tracking-wide h-10 px-6 bg-primary text-primary-foreground hover:bg-primary/90 rounded-none transition-colors border-2 border-primary">
            <Plus className="w-4 h-4 mr-2" />
            New Entry
          </Link>
        </div>
      </div>

      <div className="flex items-center gap-4 bg-muted/30 p-4 border">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or SKU..." 
            className="pl-9 h-10 font-mono text-sm bg-background"
          />
        </div>
        <div className="text-xs font-mono uppercase text-muted-foreground tracking-wider">
          Total Entries: {products?.length || 0}
        </div>
      </div>

      <div className="bg-card border-2 border-border overflow-hidden">
        <Table>
          <TableHeader className="bg-primary">
            <TableRow className="hover:bg-primary border-none">
              <TableHead className="text-primary-foreground font-mono text-xs uppercase tracking-wider h-10">Product Name</TableHead>
              <TableHead className="text-primary-foreground font-mono text-xs uppercase tracking-wider h-10">Variants</TableHead>
              <TableHead className="text-primary-foreground font-mono text-xs uppercase tracking-wider h-10">Base Price</TableHead>
              <TableHead className="text-primary-foreground font-mono text-xs uppercase tracking-wider h-10">Status / Channel</TableHead>
              <TableHead className="text-primary-foreground font-mono text-xs uppercase tracking-wider h-10">Shopify Link</TableHead>
              <TableHead className="text-right text-primary-foreground font-mono text-xs uppercase tracking-wider h-10">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered?.map((product) => (
              <TableRow key={product.id} className="group hover:bg-muted/30 transition-colors">
                <TableCell>
                  <div className="flex items-center gap-3">
                    {product.images?.[0] ? (
                      <div className="w-10 h-10 shrink-0 border bg-muted">
                        <img src={product.images[0].url} alt={product.name} className="w-full h-full object-cover" />
                      </div>
                    ) : (
                      <div className="w-10 h-10 shrink-0 border bg-muted flex items-center justify-center text-[10px] text-muted-foreground font-mono uppercase">
                        No Img
                      </div>
                    )}
                    <div>
                      <div className="font-bold text-base leading-tight">{product.name}</div>
                      {product.preOrder && <Badge variant="outline" className="rounded-none mt-1 border-accent text-accent bg-accent/10 text-[9px] uppercase px-1.5 py-0 leading-tight">Pre-order Active</Badge>}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="font-mono text-xs">
                    {product.variants?.length || 0} var
                  </div>
                  <div className="font-mono text-xs text-muted-foreground">
                    {(product.variants || []).reduce((acc, v) => acc + (v.inventory || 0), 0)} stk
                  </div>
                </TableCell>
                <TableCell className="font-mono text-sm font-semibold">
                  ${product.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </TableCell>
                <TableCell>
                  <div className="flex flex-col gap-1 items-start">
                    <Badge variant={product.status === 'active' ? 'default' : 'secondary'} className="rounded-none font-mono text-[10px] uppercase py-0 tracking-wider">
                      {product.status}
                    </Badge>
                    <Badge variant="outline" className="rounded-none font-mono text-[10px] uppercase py-0 border-muted-foreground/30 text-muted-foreground">
                      {product.channel}
                    </Badge>
                  </div>
                </TableCell>
                <TableCell>
                  {product.shopifySynced && product.shopifyProductId ? (
                     <span className="text-[11px] text-emerald-700 font-mono uppercase flex items-center bg-emerald-100 px-2 py-1 w-fit border border-emerald-200">
                       <span className="w-1.5 h-1.5 rounded-none bg-emerald-600 mr-2 animate-pulse"></span> Linked
                     </span>
                  ) : (
                     <span className="text-[11px] text-muted-foreground font-mono uppercase flex items-center bg-muted/50 px-2 py-1 w-fit border border-muted">
                       <AlertCircle className="w-3 h-3 mr-1" /> Unlinked
                     </span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="outline" size="icon" onClick={() => handleSync(product.id.toString())} title="Force Sync to Shopify" disabled={syncProduct.isPending} className="h-8 w-8 rounded-none">
                      <RefreshCw className={`w-3.5 h-3.5 ${syncProduct.isPending ? 'animate-spin text-primary' : ''}`} />
                    </Button>
                    <Link href={`/admin/products/${product.id}`} className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors hover:bg-primary hover:text-primary-foreground h-8 w-8 border bg-background rounded-none">
                      <Edit className="w-3.5 h-3.5" />
                    </Link>
                    <Link href={`/admin/products/new?duplicate=${product.id}`} className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors hover:bg-primary hover:text-primary-foreground h-8 w-8 border bg-background rounded-none" title="Duplicate product">
                      <Copy className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filtered?.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-16 text-muted-foreground bg-muted/10">
                  <Settings className="w-8 h-8 mx-auto mb-3 opacity-20" />
                  <p className="font-mono text-sm uppercase tracking-widest">No entries found.</p>
                  {search && (
                    <Button variant="link" onClick={() => setSearch('')} className="mt-2 text-xs font-mono uppercase">
                      Clear Search
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
