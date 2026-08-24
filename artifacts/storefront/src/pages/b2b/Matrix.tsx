import {
  useGetB2BMatrix,
  useCreateB2BOrder,
  useListB2BArtwork,
  WholesaleOrderInputPaymentTerms,
  type TeamMemberPersonalization,
  type B2BCatalogProduct,
} from '@workspace/api-client-react';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
  Button, Input, Card, CardHeader, CardTitle, CardContent,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui';
import { useMemo, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { ImageIcon, X, Paperclip, FileImage, Check, Users, Plus, Copy, Trash2 } from 'lucide-react';
import { AuthenticatedArtworkPreview } from './AuthenticatedArtworkPreview';

type CatalogProduct = B2BCatalogProduct;
type PersonalizationRow = {
  id: string;
  memberName: string;
  variantId?: number;
  quantity: number;
  printedName: string;
};
type RowErrors = Partial<Record<'memberName' | 'variantId' | 'quantity' | 'printedName', string>>;
type OrderMatrixItem = {
  productId: number;
  variantId?: number;
  quantity: number;
  unitPrice: number;
  artworkId?: number;
  teamMember?: TeamMemberPersonalization;
};

export default function B2BMatrix() {
  const { data: catalog, isLoading } = useGetB2BMatrix();
  const { data: artworks = [] } = useListB2BArtwork();
  const createOrder = useCreateB2BOrder();
  const [, setLocation] = useLocation();
  const rowId = useRef(0);

  // quantities[productId][variantId] = non-personalized bulk amount
  const [quantities, setQuantities] = useState<Record<number, Record<number, number>>>({});
  // personalizationRows[productId] = named team-member lines
  const [personalizationRows, setPersonalizationRows] = useState<Record<number, PersonalizationRow[]>>({});
  const [personalizationErrors, setPersonalizationErrors] = useState<Record<number, Record<string, RowErrors>>>({});
  const [editorProductId, setEditorProductId] = useState<number | null>(null);
  // artworkSelections[productId] = artworkId. Artwork is deliberately product-level.
  const [artworkSelections, setArtworkSelections] = useState<Record<number, number>>({});
  const [pickerOpenFor, setPickerOpenFor] = useState<number | null>(null);

  const nextRowId = () => {
    rowId.current += 1;
    return `member-${rowId.current}`;
  };

  const handleQuantityChange = (productId: number, variantId: number, val: string) => {
    const amount = parseInt(val, 10) || 0;
    setQuantities(prev => ({
      ...prev,
      [productId]: { ...prev[productId], [variantId]: Math.max(0, amount) },
    }));
  };

  const selectArtwork = (productId: number, artworkId: number) => {
    setArtworkSelections(prev => ({ ...prev, [productId]: artworkId }));
    setPickerOpenFor(null);
  };

  const clearArtwork = (productId: number) => {
    setArtworkSelections(prev => {
      const next = { ...prev };
      delete next[productId];
      return next;
    });
  };

  const openEditor = (productId: number) => setEditorProductId(productId);

  const addMemberRow = (product: CatalogProduct) => {
    const firstVariant = product.variants[0];
    const row: PersonalizationRow = {
      id: nextRowId(),
      memberName: '',
      variantId: firstVariant?.id,
      quantity: 1,
      printedName: '',
    };
    setPersonalizationRows(prev => ({
      ...prev,
      [product.id]: [...(prev[product.id] ?? []), row],
    }));
  };

  const updateMemberRow = (
    productId: number,
    rowIdToUpdate: string,
    field: keyof Omit<PersonalizationRow, 'id'>,
    value: string | number | undefined,
  ) => {
    setPersonalizationRows(prev => ({
      ...prev,
      [productId]: (prev[productId] ?? []).map(row => {
        if (row.id !== rowIdToUpdate) return row;
        if (field === 'memberName') {
          const memberName = String(value);
          const printedName = !row.printedName || row.printedName === row.memberName
            ? memberName
            : row.printedName;
          return { ...row, memberName, printedName };
        }
        return { ...row, [field]: value };
      }),
    }));
    setPersonalizationErrors(prev => {
      const productErrors = { ...(prev[productId] ?? {}) };
      const rowErrors = { ...(productErrors[rowIdToUpdate] ?? {}) };
      delete rowErrors[field as keyof RowErrors];
      productErrors[rowIdToUpdate] = rowErrors;
      return { ...prev, [productId]: productErrors };
    });
  };

  const removeMemberRow = (productId: number, rowIdToRemove: string) => {
    setPersonalizationRows(prev => ({
      ...prev,
      [productId]: (prev[productId] ?? []).filter(row => row.id !== rowIdToRemove),
    }));
    setPersonalizationErrors(prev => {
      const next = { ...prev, [productId]: { ...(prev[productId] ?? {}) } };
      delete next[productId][rowIdToRemove];
      return next;
    });
  };

  const duplicateMemberRow = (productId: number, row: PersonalizationRow) => {
    setPersonalizationRows(prev => ({
      ...prev,
      [productId]: [...(prev[productId] ?? []), { ...row, id: nextRowId() }],
    }));
  };

  const validateProductRows = (productId: number) => {
    const rows = personalizationRows[productId] ?? [];
    const errors: Record<string, RowErrors> = {};
    rows.forEach(row => {
      const rowErrors: RowErrors = {};
      if (!row.memberName.trim()) rowErrors.memberName = 'Member name is required.';
      if (!row.variantId) rowErrors.variantId = 'Choose a variant.';
      if (!Number.isInteger(row.quantity) || row.quantity < 1) rowErrors.quantity = 'Enter at least 1.';
      if (!row.printedName.trim()) rowErrors.printedName = 'Printed name is required.';
      if (Object.keys(rowErrors).length > 0) errors[row.id] = rowErrors;
    });
    setPersonalizationErrors(prev => ({ ...prev, [productId]: errors }));
    return Object.keys(errors).length === 0;
  };

  const cartSummary = useMemo(() => {
    let totalItems = 0;
    let totalCost = 0;
    let personalizedItems = 0;
    const items: OrderMatrixItem[] = [];

    if (!catalog) return { totalItems, totalCost, personalizedItems, items };

    catalog.forEach(product => {
      const artworkId = artworkSelections[product.id];
      product.variants.forEach(variant => {
        const q = quantities[product.id]?.[variant.id] || 0;
        if (q > 0) {
          totalItems += q;
          totalCost += q * product.wholesalePrice;
          items.push({
            productId: product.id,
            variantId: variant.id,
            quantity: q,
            unitPrice: product.wholesalePrice,
            ...(artworkId != null ? { artworkId } : {}),
          });
        }
      });

      (personalizationRows[product.id] ?? []).forEach(row => {
        if (row.quantity > 0) {
          totalItems += row.quantity;
          personalizedItems += row.quantity;
          totalCost += row.quantity * product.wholesalePrice;
          items.push({
            productId: product.id,
            ...(row.variantId != null ? { variantId: row.variantId } : {}),
            quantity: row.quantity,
            unitPrice: product.wholesalePrice,
            ...(artworkId != null ? { artworkId } : {}),
            teamMember: { memberName: row.memberName, printedName: row.printedName },
          });
        }
      });
    });

    return { totalItems, totalCost, personalizedItems, items };
  }, [catalog, quantities, personalizationRows, artworkSelections]);

  const handleSubmitOrder = () => {
    const productsWithRows = Object.keys(personalizationRows)
      .map(Number)
      .filter(productId => (personalizationRows[productId] ?? []).length > 0);
    const invalidProductId = productsWithRows.find(productId => !validateProductRows(productId));
    if (invalidProductId != null) {
      setEditorProductId(invalidProductId);
      return;
    }
    if (cartSummary.items.length === 0) return;
    createOrder.mutate(
      { data: { paymentTerms: WholesaleOrderInputPaymentTerms.net30, items: cartSummary.items } },
      { onSuccess: () => setLocation('/b2b/orders') },
    );
  };

  const artworkById = useMemo(
    () => Object.fromEntries((artworks ?? []).map(a => [a.id, a])),
    [artworks],
  );
  const pickerProduct = pickerOpenFor != null ? catalog?.find(p => p.id === pickerOpenFor) : null;
  const currentArtworkId = pickerOpenFor != null ? artworkSelections[pickerOpenFor] : undefined;
  const editorProduct = editorProductId != null ? catalog?.find(p => p.id === editorProductId) : null;
  const editorRows = editorProduct ? personalizationRows[editorProduct.id] ?? [] : [];

  if (isLoading) return <div className="animate-pulse p-8">Loading matrix grid…</div>;

  return (
    <>
      {editorProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setEditorProductId(null)}>
          <div className="bg-white shadow-2xl w-full max-w-5xl max-h-[88vh] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b bg-zinc-900 text-white shrink-0">
              <div>
                <p className="text-xs font-mono uppercase tracking-widest text-zinc-400 mb-0.5">Optional personalization</p>
                <h2 className="text-lg font-serif">{editorProduct.name}</h2>
              </div>
              <button onClick={() => setEditorProductId(null)} className="text-zinc-400 hover:text-white transition-colors" aria-label="Close personalization editor">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-6 py-4 bg-emerald-50 border-b border-emerald-100 flex items-start gap-3">
              <Users className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" />
              <p className="text-xs text-emerald-900">
                Add one row per team member. These quantities are separate from the regular bulk quantities in the matrix.
                Shared artwork stays attached once to this product.
              </p>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {editorRows.length === 0 && (
                <div className="border border-dashed border-zinc-300 py-10 text-center text-sm text-zinc-500">
                  No personalized members yet. Add a row to get started.
                </div>
              )}
              {editorRows.map((row, index) => {
                const errors = personalizationErrors[editorProduct.id]?.[row.id] ?? {};
                return (
                  <div key={row.id} className="border border-zinc-200 bg-zinc-50 p-3">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">Member {index + 1}</span>
                      <div className="flex gap-1">
                        <Button type="button" size="sm" variant="ghost" onClick={() => duplicateMemberRow(editorProduct.id, row)} className="h-7 px-2 text-xs">
                          <Copy className="w-3 h-3 mr-1" /> Duplicate
                        </Button>
                        <Button type="button" size="sm" variant="ghost" onClick={() => removeMemberRow(editorProduct.id, row.id)} className="h-7 px-2 text-xs text-red-600 hover:text-red-700">
                          <Trash2 className="w-3 h-3 mr-1" /> Remove
                        </Button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-[1.1fr_1.4fr_90px_1.1fr] gap-3 items-start">
                      <label className="space-y-1">
                        <span className="text-[10px] uppercase font-mono text-zinc-500">Member name</span>
                        <Input
                          value={row.memberName}
                          onChange={e => updateMemberRow(editorProduct.id, row.id, 'memberName', e.target.value)}
                          placeholder="e.g. Jordan Lee"
                          className={`h-9 bg-white ${errors.memberName ? 'border-red-500' : ''}`}
                        />
                        {errors.memberName && <span className="text-[11px] text-red-600">{errors.memberName}</span>}
                      </label>
                      <label className="space-y-1">
                        <span className="text-[10px] uppercase font-mono text-zinc-500">Variant</span>
                        <Select
                          value={row.variantId?.toString() ?? ''}
                          onValueChange={value => updateMemberRow(editorProduct.id, row.id, 'variantId', Number(value))}
                        >
                          <SelectTrigger className={`h-9 bg-white ${errors.variantId ? 'border-red-500' : ''}`}><SelectValue placeholder="Choose a variant" /></SelectTrigger>
                          <SelectContent>
                            {editorProduct.variants.map(variant => (
                              <SelectItem key={variant.id} value={variant.id.toString()}>
                                {[variant.color, variant.size ? `/ ${variant.size}` : '', `(${variant.sku})`].filter(Boolean).join(' ')}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {errors.variantId && <span className="text-[11px] text-red-600">{errors.variantId}</span>}
                      </label>
                      <label className="space-y-1">
                        <span className="text-[10px] uppercase font-mono text-zinc-500">Qty</span>
                        <Input
                          type="number"
                          min="1"
                          value={row.quantity || ''}
                          onChange={e => updateMemberRow(editorProduct.id, row.id, 'quantity', Math.max(0, parseInt(e.target.value, 10) || 0))}
                          className={`h-9 bg-white ${errors.quantity ? 'border-red-500' : ''}`}
                        />
                        {errors.quantity && <span className="text-[11px] text-red-600">{errors.quantity}</span>}
                      </label>
                      <label className="space-y-1">
                        <span className="text-[10px] uppercase font-mono text-zinc-500">Printed name</span>
                        <Input
                          value={row.printedName}
                          onChange={e => updateMemberRow(editorProduct.id, row.id, 'printedName', e.target.value)}
                          placeholder="Defaults from member name"
                          className={`h-9 bg-white font-medium ${errors.printedName ? 'border-red-500' : ''}`}
                        />
                        {errors.printedName && <span className="text-[11px] text-red-600">{errors.printedName}</span>}
                      </label>
                    </div>
                  </div>
                );
              })}
              <Button type="button" variant="outline" onClick={() => addMemberRow(editorProduct)} className="rounded-none">
                <Plus className="w-4 h-4 mr-2" /> Add team member
              </Button>
            </div>
            <div className="border-t p-4 bg-zinc-50 flex items-center justify-between shrink-0">
              <p className="text-xs text-zinc-500">{editorRows.length} member row{editorRows.length === 1 ? '' : 's'} · {editorRows.reduce((sum, row) => sum + row.quantity, 0)} units</p>
              <div className="flex gap-2">
                <Button type="button" variant="ghost" onClick={() => setEditorProductId(null)} className="rounded-none">Back to matrix</Button>
                <Button type="button" onClick={() => validateProductRows(editorProduct.id) && setEditorProductId(null)} className="rounded-none bg-emerald-600 hover:bg-emerald-700 text-white">
                  <Check className="w-4 h-4 mr-2" /> Save personalization
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {pickerOpenFor != null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setPickerOpenFor(null)}>
          <div className="bg-white shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b bg-zinc-900 text-white shrink-0">
              <div>
                <p className="text-xs font-mono uppercase tracking-widest text-zinc-400 mb-0.5">Attach artwork to</p>
                <h2 className="text-lg font-serif">{pickerProduct?.name}</h2>
              </div>
              <button onClick={() => setPickerOpenFor(null)} className="text-zinc-400 hover:text-white transition-colors" aria-label="Close artwork picker"><X className="w-5 h-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              {artworks.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center text-zinc-500">
                  <FileImage className="w-12 h-12 text-zinc-200 mb-3" />
                  <p className="font-medium">No artwork in library</p>
                  <p className="text-sm mt-1">Upload files in the Artwork Library tab first.</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-4">
                  {artworks.map(art => {
                    const isSelected = currentArtworkId === art.id;
                    return (
                      <button key={art.id} onClick={() => selectArtwork(pickerOpenFor!, art.id)} className={`group relative border-2 transition-all text-left focus:outline-none ${isSelected ? 'border-emerald-600 shadow-md' : 'border-zinc-200 hover:border-zinc-400'}`}>
                        {isSelected && <div className="absolute top-2 right-2 w-6 h-6 bg-emerald-600 flex items-center justify-center z-10"><Check className="w-3.5 h-3.5 text-white" /></div>}
                        <div className="aspect-square bg-zinc-100 flex items-center justify-center p-3 overflow-hidden">
                          {art.fileType?.includes('image') || art.url?.match(/\.(png|jpe?g|gif|svg|webp)$/i) ? (
                            <AuthenticatedArtworkPreview url={art.url} name={art.name} fileType={art.fileType} imageClassName="max-w-full max-h-full object-contain" fallbackClassName="w-10 h-10 text-zinc-300" />
                          ) : <FileImage className="w-10 h-10 text-zinc-300" />}
                        </div>
                        <div className="p-2 border-t bg-white">
                          <p className="text-xs font-medium truncate" title={art.name}>{art.name}</p>
                          <p className="text-[10px] text-zinc-400 font-mono mt-0.5 uppercase">{art.fileType?.split('/')[1] ?? 'file'}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            {currentArtworkId != null && (
              <div className="border-t p-4 bg-zinc-50 flex items-center justify-between shrink-0">
                <span className="text-sm text-zinc-600 flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /><span><strong>{artworkById[currentArtworkId]?.name}</strong> attached</span></span>
                <button onClick={() => { clearArtwork(pickerOpenFor!); setPickerOpenFor(null); }} className="text-xs text-red-500 hover:text-red-700 font-medium underline">Remove artwork</button>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex h-full gap-6 items-start">
        <div className="flex-1 bg-white border shadow-sm overflow-hidden flex flex-col h-[calc(100vh-10rem)]">
          <div className="p-4 border-b bg-zinc-50 flex items-center justify-between shrink-0">
            <div>
              <h2 className="font-semibold text-lg font-serif">Batch Order Matrix</h2>
              <p className="text-[11px] text-zinc-500 mt-0.5">Bulk quantities and personalized quantities are counted separately.</p>
            </div>
            <span className="text-xs text-muted-foreground font-mono uppercase tracking-widest">Rapid Procurement</span>
          </div>
          <div className="flex-1 overflow-auto">
            <Table>
              <TableHeader className="bg-zinc-50 sticky top-0 z-10">
                <TableRow>
                  <TableHead className="w-[240px]">Product</TableHead>
                  <TableHead>Variant</TableHead>
                  <TableHead className="text-right">W/S Price</TableHead>
                  <TableHead className="text-center w-[110px]">Bulk Qty</TableHead>
                  <TableHead className="text-right">Line Total</TableHead>
                  <TableHead className="w-[180px]">Artwork</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {catalog?.map(product =>
                  product.variants.map((variant, idx) => {
                    const q = quantities[product.id]?.[variant.id] || 0;
                    const lineTotal = q * product.wholesalePrice;
                    const selectedArtworkId = artworkSelections[product.id];
                    const selectedArtwork = selectedArtworkId != null ? artworkById[selectedArtworkId] : undefined;
                    const isFirstRow = idx === 0;
                    const isLastRow = idx === product.variants.length - 1;
                    const memberCount = (personalizationRows[product.id] ?? []).length;
                    return (
                      <TableRow key={`${product.id}-${variant.id}`} className={isLastRow ? 'border-b-2' : ''}>
                        <TableCell className="font-medium text-sm align-top pt-3">
                          {isFirstRow && (
                            <>
                              <div>{product.name}</div>
                              <button onClick={() => openEditor(product.id)} className="mt-2 inline-flex items-center gap-1 text-[11px] text-emerald-700 hover:text-emerald-900 font-medium">
                                <Users className="w-3 h-3" /> {memberCount > 0 ? `Edit ${memberCount} personalized row${memberCount === 1 ? '' : 's'}` : 'Add personalization'}
                              </button>
                            </>
                          )}
                        </TableCell>
                        <TableCell className="text-xs font-mono text-zinc-600">{[variant.color, variant.size ? `/ ${variant.size}` : '', `(${variant.sku})`].filter(Boolean).join(' ')}</TableCell>
                        <TableCell className="text-right font-mono text-xs">${product.wholesalePrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}</TableCell>
                        <TableCell className="p-2">
                          <Input type="number" min="0" value={q || ''} onChange={e => handleQuantityChange(product.id, variant.id, e.target.value)} className="h-8 rounded-none font-mono text-center px-1" />
                        </TableCell>
                        <TableCell className="text-right font-mono text-sm font-medium">{q > 0 ? `$${lineTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : '-'}</TableCell>
                        <TableCell className="align-top pt-2">
                          {isFirstRow && (selectedArtwork ? (
                            <div className="flex items-center gap-2 group">
                              <div className="w-8 h-8 border border-zinc-200 bg-zinc-50 flex items-center justify-center shrink-0 overflow-hidden">
                                {selectedArtwork.fileType?.includes('image') || selectedArtwork.url?.match(/\.(png|jpe?g|gif|svg|webp)$/i) ? (
                                  <AuthenticatedArtworkPreview url={selectedArtwork.url} name={selectedArtwork.name} fileType={selectedArtwork.fileType} imageClassName="w-full h-full object-cover" fallbackClassName="w-4 h-4 text-zinc-300" />
                                ) : <FileImage className="w-4 h-4 text-zinc-300" />}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-[11px] font-medium truncate leading-tight" title={selectedArtwork.name}>{selectedArtwork.name}</p>
                                <button onClick={() => setPickerOpenFor(product.id)} className="text-[10px] text-zinc-400 hover:text-zinc-700 underline leading-tight">Change</button>
                              </div>
                              <button onClick={() => clearArtwork(product.id)} title="Remove artwork" className="shrink-0 text-zinc-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"><X className="w-3.5 h-3.5" /></button>
                            </div>
                          ) : (
                            <button onClick={() => setPickerOpenFor(product.id)} className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-700 transition-colors group" title="Attach artwork from library">
                              <Paperclip className="w-3.5 h-3.5" /><span className="group-hover:underline">Attach artwork</span>
                            </button>
                          ))}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        <div className="w-80 shrink-0">
          <Card className="rounded-none sticky top-6 shadow-md border-zinc-300">
            <CardHeader className="bg-zinc-900 text-white border-b border-zinc-800"><CardTitle className="text-lg font-serif">Purchase Order</CardTitle></CardHeader>
            <CardContent className="p-0">
              <div className="p-6 space-y-4">
                <div className="flex justify-between items-baseline border-b pb-4"><span className="text-sm font-medium">Total Units</span><span className="text-xl font-mono">{cartSummary.totalItems}</span></div>
                {cartSummary.personalizedItems > 0 && (
                  <div className="flex justify-between items-baseline text-emerald-700"><span className="text-sm font-medium flex items-center gap-1.5"><Users className="w-3.5 h-3.5" /> Personalized</span><span className="font-mono">{cartSummary.personalizedItems} units</span></div>
                )}
                <div className="flex justify-between items-baseline"><span className="text-sm font-medium">Order Value</span><span className="text-2xl font-mono font-bold tracking-tighter">${cartSummary.totalCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span></div>
                {cartSummary.personalizedItems > 0 && <p className="text-[11px] text-zinc-500 border-t pt-3">Personalized lines use the same wholesale price as regular bulk quantities.</p>}
                {Object.keys(artworkSelections).length > 0 && (
                  <div className="border-t pt-4 space-y-2">
                    <p className="text-xs font-mono uppercase tracking-widest text-zinc-400">Attached Artwork</p>
                    {Object.entries(artworkSelections).map(([pid, aid]) => {
                      const product = catalog?.find(p => p.id === Number(pid));
                      const art = artworkById[aid];
                      if (!product || !art) return null;
                      return <div key={pid} className="flex items-center gap-2"><ImageIcon className="w-3.5 h-3.5 text-zinc-400 shrink-0" /><div className="flex-1 min-w-0"><p className="text-[11px] font-medium truncate">{product.name}</p><p className="text-[10px] text-zinc-400 truncate">{art.name}</p></div></div>;
                    })}
                  </div>
                )}
              </div>
              <div className="p-6 pt-0">
                <Button onClick={handleSubmitOrder} disabled={cartSummary.totalItems === 0 || createOrder.isPending} className="w-full h-12 rounded-none bg-emerald-600 hover:bg-emerald-700 text-white font-bold uppercase tracking-wider transition-colors">
                  {createOrder.isPending ? 'Transmitting…' : 'Submit Order'}
                </Button>
                <p className="text-[10px] text-center mt-3 text-muted-foreground font-mono uppercase tracking-wide">Standard Net 30 Terms Apply</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}