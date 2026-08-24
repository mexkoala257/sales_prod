import { useState } from 'react';
import { Button, Input, Label, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Badge } from '@/components/ui';
import { Wand2, LayoutGrid, X, AlertTriangle } from 'lucide-react';
import { VariantInput } from '@workspace/api-client-react';

interface ProductVariantsMatrixProps {
  variants: VariantInput[];
  onChange: (variants: VariantInput[]) => void;
  baseSku: string;
  basePrice: number;
}

interface PendingVariant extends VariantInput {
  key: string;
}

export function ProductVariantsMatrix({ variants, onChange, baseSku, basePrice }: ProductVariantsMatrixProps) {
  const [colorsStr, setColorsStr] = useState('');
  const [sizesStr, setSizesStr] = useState('');
  const [bulkPrice, setBulkPrice] = useState<string>('');
  const [bulkInv, setBulkInv] = useState<string>('');
  const [pendingRows, setPendingRows] = useState<PendingVariant[]>([]);

  const updateVariant = (index: number, updates: Partial<VariantInput>) => {
    const newVars = [...variants];
    newVars[index] = { ...newVars[index], ...updates };
    onChange(newVars);
  };

  const removeVariant = (index: number) => {
    const newVars = [...variants];
    newVars.splice(index, 1);
    onChange(newVars);
  };

  const addEmptyVariant = () => {
    onChange([...variants, {
      sku: `${baseSku || 'SKU'}-${variants.length + 1}`,
      inventory: 0,
      price: basePrice,
      color: '',
      size: ''
    }]);
  };

  const previewMatrix = () => {
    const colors = colorsStr.split(',').map(s => s.trim()).filter(Boolean);
    const sizes = sizesStr.split(',').map(s => s.trim()).filter(Boolean);
    
    if (!colors.length && !sizes.length) return;
    
    // If only one axis is provided, pretend the other has a single empty item for the cartesian product
    const effColors = colors.length ? colors : [''];
    const effSizes = sizes.length ? sizes : [''];
    
    const newMatrix: PendingVariant[] = [];
    let skuCounter = 1;
    
    for (const c of effColors) {
      for (const s of effSizes) {
        // Only add if this combination doesn't exist
        const exists = variants.find(v => (v.color || '') === c && (v.size || '') === s);
        if (!exists) {
          const suffix = [c.substring(0,3).toUpperCase(), s].filter(Boolean).join('-');
          newMatrix.push({
            key: `${c.toLowerCase()}|${s.toLowerCase()}`,
            sku: `${baseSku || 'SKU'}-${suffix || skuCounter}`,
            inventory: 0,
            price: basePrice,
            color: c,
            size: s
          });
          skuCounter++;
        }
      }
    }
    
    setPendingRows(newMatrix);
  };

  const commitMatrix = () => {
    if (!pendingRows.length) return;
    const rows = pendingRows.map(({ key: _key, ...variant }) => variant);
    if (variants.length === 1 && !variants[0].id && !variants[0].color && !variants[0].size) {
      onChange(rows);
    } else {
      onChange([...variants, ...rows]);
    }
    setPendingRows([]);
    setColorsStr('');
    setSizesStr('');
  };

  const applyBulk = () => {
    const p = bulkPrice !== '' ? parseFloat(bulkPrice) : null;
    const i = bulkInv !== '' ? parseInt(bulkInv, 10) : null;
    
    if (p === null && i === null) return;
    
    const newVars = variants.map(v => ({
      ...v,
      ...(p !== null ? { price: p } : {}),
      ...(i !== null ? { inventory: i } : {})
    }));
    onChange(newVars);
    
    setBulkPrice('');
    setBulkInv('');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b pb-4">
        <div>
          <h3 className="text-lg font-bold flex items-center gap-2">
            <LayoutGrid className="w-5 h-5 text-muted-foreground" />
            Variant Matrix
          </h3>
          <p className="text-sm text-muted-foreground mt-1">Manage color/size combinations and track SKU-level catalog data.</p>
        </div>
      </div>

      {/* Generator Tool */}
      <div className="bg-secondary/30 p-4 border border-secondary">
        <div className="flex items-center gap-2 mb-3">
          <Wand2 className="w-4 h-4 text-accent" />
          <h4 className="font-mono text-sm uppercase font-bold text-accent-foreground">Matrix Generator</h4>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-4 space-y-1">
            <Label className="font-mono text-[10px] uppercase text-muted-foreground">Colors (comma separated)</Label>
            <Input value={colorsStr} onChange={e => setColorsStr(e.target.value)} placeholder="Black, Navy, Olive" className="h-9 font-mono text-sm bg-background" />
          </div>
          <div className="md:col-span-4 space-y-1">
            <Label className="font-mono text-[10px] uppercase text-muted-foreground">Sizes (comma separated)</Label>
            <Input value={sizesStr} onChange={e => setSizesStr(e.target.value)} placeholder="S, M, L, XL" className="h-9 font-mono text-sm bg-background" />
          </div>
          <div className="md:col-span-4">
            <Button type="button" onClick={previewMatrix} className="w-full h-9 font-mono uppercase text-xs">
              Preview combinations
            </Button>
          </div>
        </div>
        {pendingRows.length > 0 && (
          <div className="mt-4 border bg-background p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-xs uppercase font-bold">{pendingRows.length} new combination{pendingRows.length === 1 ? '' : 's'} ready to add</p>
                <p className="text-xs text-muted-foreground mt-1">Remove any unwanted combinations before they reach the matrix.</p>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setPendingRows([])} className="font-mono text-xs uppercase">Discard</Button>
                <Button type="button" size="sm" onClick={commitMatrix} className="font-mono text-xs uppercase">Add selected</Button>
              </div>
            </div>
            {pendingRows.length >= 25 && (
              <div className="flex items-start gap-2 border-l-4 border-amber-500 bg-amber-50 p-3 text-xs text-amber-950">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>This will add {pendingRows.length} variants. Confirm the selection before committing a large matrix.</span>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {pendingRows.map((row) => (
                <Badge key={row.key} variant="outline" className="gap-1 rounded-none font-mono text-[10px]">
                  {[row.color, row.size].filter(Boolean).join(' / ') || row.sku}
                  <button type="button" className="ml-1 hover:text-destructive" onClick={() => setPendingRows((current) => current.filter((candidate) => candidate.key !== row.key))} aria-label={`Remove ${row.color} ${row.size}`}>
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bulk Edit Tool */}
      {variants.length > 1 && (
        <div className="flex items-end gap-4 p-3 bg-muted/30 border border-muted">
          <div className="text-sm font-mono uppercase font-bold text-muted-foreground mr-4">Bulk Edit:</div>
          <div className="space-y-1 w-32">
            <Label className="font-mono text-[10px] uppercase text-muted-foreground">Price</Label>
            <Input type="number" step="0.01" value={bulkPrice} onChange={e => setBulkPrice(e.target.value)} placeholder="Price" className="h-8 text-xs font-mono" />
          </div>
          <div className="space-y-1 w-32">
            <Label className="font-mono text-[10px] uppercase text-muted-foreground">Inventory</Label>
            <Input type="number" value={bulkInv} onChange={e => setBulkInv(e.target.value)} placeholder="Stock" className="h-8 text-xs font-mono" />
          </div>
          <Button type="button" variant="secondary" size="sm" onClick={applyBulk} className="h-8 text-xs font-mono uppercase">Apply to All</Button>
        </div>
      )}

      {/* Matrix Table */}
      <div className="border bg-card overflow-hidden">
        <Table>
          <TableHeader className="bg-primary text-primary-foreground">
            <TableRow className="hover:bg-primary">
              <TableHead className="text-primary-foreground font-mono text-xs uppercase w-32">Color</TableHead>
              <TableHead className="text-primary-foreground font-mono text-xs uppercase w-24">Size</TableHead>
              <TableHead className="text-primary-foreground font-mono text-xs uppercase min-w-[140px]">SKU</TableHead>
              <TableHead className="text-primary-foreground font-mono text-xs uppercase w-32">Price ($)</TableHead>
              <TableHead className="text-primary-foreground font-mono text-xs uppercase w-24">Inv</TableHead>
              <TableHead className="text-primary-foreground w-12 text-center"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {variants.map((v, i) => (
              <TableRow key={v.id || i} className="group hover:bg-muted/30">
                <TableCell className="p-2">
                  <Input value={v.color || ''} onChange={e => updateVariant(i, { color: e.target.value })} className="h-8 text-sm bg-transparent border-transparent hover:border-input focus:bg-background focus:border-ring" placeholder="-" />
                </TableCell>
                <TableCell className="p-2">
                  <Input value={v.size || ''} onChange={e => updateVariant(i, { size: e.target.value })} className="h-8 text-sm bg-transparent border-transparent hover:border-input focus:bg-background focus:border-ring uppercase" placeholder="-" />
                </TableCell>
                <TableCell className="p-2">
                  <Input value={v.sku} onChange={e => updateVariant(i, { sku: e.target.value })} className="h-8 text-sm font-mono bg-transparent border-transparent hover:border-input focus:bg-background focus:border-ring" />
                </TableCell>
                <TableCell className="p-2">
                  <Input type="number" step="0.01" value={v.price === null || v.price === undefined ? '' : v.price.toFixed(2)} onChange={e => updateVariant(i, { price: e.target.value ? parseFloat(e.target.value) : undefined })} className="h-8 text-sm font-mono bg-transparent border-transparent hover:border-input focus:bg-background focus:border-ring" placeholder={basePrice.toFixed(2)} />
                </TableCell>
                <TableCell className="p-2">
                  <Input type="number" value={v.inventory} onChange={e => updateVariant(i, { inventory: parseInt(e.target.value) || 0 })} className="h-8 text-sm font-mono bg-transparent border-transparent hover:border-input focus:bg-background focus:border-ring" />
                </TableCell>
                <TableCell className="p-2 text-center">
                  {variants.length > 1 && (
                    <Button type="button" variant="ghost" size="icon" onClick={() => removeVariant(i)} className="h-8 w-8 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity">
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <div className="p-2 border-t bg-muted/20">
          <Button type="button" variant="ghost" size="sm" onClick={addEmptyVariant} className="font-mono text-xs uppercase w-full border border-dashed border-muted-foreground/30 hover:border-primary">
            + Add Row
          </Button>
        </div>
      </div>
    </div>
  );
}
