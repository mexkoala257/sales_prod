import { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useParams, useSearch } from 'wouter';
import { 
  useCreateProduct, 
  useUpdateProduct, 
  useGetAdminProduct, 
  ProductInputStatus, 
  ProductInputChannel, 
  getListAdminProductsQueryKey,
  ProductInput,
  VariantInput,
  ImageInput,
  CustomizationOption
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle, Button, Input, Label, Textarea, Badge } from '@/components/ui';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Save, ArrowLeft, Archive, EyeOff, LayoutDashboard, Copy, Check } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

import { ProductImagesBulk } from './components/ProductImagesBulk';
import { ProductVariantsMatrix } from './components/ProductVariantsMatrix';
import { ProductCustomizations } from './components/ProductCustomizations';

const DEFAULT_FORM_DATA = {
  name: '',
  description: '',
  price: 0,
  compareAtPrice: 0,
  status: ProductInputStatus.active,
  channel: ProductInputChannel.all,
  preOrder: false,
  preOrderNotice: '',
  variants: [{ sku: 'SKU-001', inventory: 10, price: 0, color: '', size: '' }],
  images: [],
  customizationOptions: [],
  categoryIds: []
};

const makeDefaultFormData = () => ({
  ...DEFAULT_FORM_DATA,
  variants: DEFAULT_FORM_DATA.variants.map((variant) => ({ ...variant })),
  images: [],
  customizationOptions: [],
  categoryIds: [],
});

const PRODUCT_TEMPLATES = [
  {
    id: 'tee',
    label: 'T-shirt',
    description: 'A classic apparel starting point with color and size variants.',
    data: {
      name: 'Classic Cotton T-Shirt',
      description: 'Everyday cotton tee with a clean, comfortable fit.',
      price: 24.99,
      compareAtPrice: 29.99,
      status: ProductInputStatus.disabled,
      channel: ProductInputChannel.all,
      preOrder: false,
      preOrderNotice: '',
      variants: [
        { sku: 'TEE-BLK-S', inventory: 0, price: 24.99, color: 'Black', size: 'S' },
        { sku: 'TEE-BLK-M', inventory: 0, price: 24.99, color: 'Black', size: 'M' },
        { sku: 'TEE-BLK-L', inventory: 0, price: 24.99, color: 'Black', size: 'L' },
      ],
      images: [],
      customizationOptions: [],
      categoryIds: [],
    },
  },
  {
    id: 'hoodie',
    label: 'Hoodie',
    description: 'A warm layer with ready-to-edit size and color options.',
    data: {
      name: 'Heavyweight Pullover Hoodie',
      description: 'Brushed fleece hoodie made for everyday team wear.',
      price: 54.99,
      compareAtPrice: 64.99,
      status: ProductInputStatus.disabled,
      channel: ProductInputChannel.all,
      preOrder: false,
      preOrderNotice: '',
      variants: [
        { sku: 'HDY-BLK-S', inventory: 0, price: 54.99, color: 'Black', size: 'S' },
        { sku: 'HDY-BLK-M', inventory: 0, price: 54.99, color: 'Black', size: 'M' },
        { sku: 'HDY-BLK-L', inventory: 0, price: 54.99, color: 'Black', size: 'L' },
      ],
      images: [],
      customizationOptions: [],
      categoryIds: [],
    },
  },
  {
    id: 'cap',
    label: 'Cap',
    description: 'A quick start for one-size headwear with color choices.',
    data: {
      name: 'Structured Team Cap',
      description: 'Adjustable structured cap with embroidered team branding.',
      price: 29.99,
      compareAtPrice: 0,
      status: ProductInputStatus.disabled,
      channel: ProductInputChannel.all,
      preOrder: false,
      preOrderNotice: '',
      variants: [
        { sku: 'CAP-BLK-OS', inventory: 0, price: 29.99, color: 'Black', size: 'One size' },
      ],
      images: [],
      customizationOptions: [],
      categoryIds: [],
    },
  },
] as const;

export default function AdminProductForm() {
  const { id } = useParams();
  const search = useSearch();
  const isNew = !id || id === 'new';
  const isEditing = !isNew;
  const duplicateProductId = isNew ? new URLSearchParams(search).get('duplicate') : null;
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const productIdToLoad = isEditing ? id || '' : duplicateProductId || '';
  const { data: product, isLoading: isProductLoading } = useGetAdminProduct(productIdToLoad, { 
    query: { enabled: Boolean(productIdToLoad) } as any 
  });
  
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();

  const [formData, setFormData] = useState<{
    name: string; description: string; price: number; compareAtPrice: number;
    status: ProductInputStatus; channel: ProductInputChannel;
    preOrder: boolean; preOrderNotice: string;
    variants: VariantInput[];
    images: ImageInput[];
    customizationOptions: CustomizationOption[];
    categoryIds: number[];
  }>(makeDefaultFormData());

  // Draft persistence for new products
  useEffect(() => {
    if (isNew && !duplicateProductId) {
      const saved = localStorage.getItem('storefront_product_draft');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          setFormData(parsed);
          toast({ title: 'Draft restored', description: 'Your unsaved product was restored.' });
        } catch (e) {
          // ignore
        }
      }
    }
  }, [isNew, duplicateProductId, toast]);

  useEffect(() => {
    if (!isNew || duplicateProductId || !formData.name) return;
    const timer = setTimeout(() => {
      localStorage.setItem('storefront_product_draft', JSON.stringify(formData));
    }, 1000);
    return () => clearTimeout(timer);
  }, [formData, isNew, duplicateProductId]);

  const initializedForSource = useRef<string | null>(null);
  useEffect(() => {
    const sourceKey = `${isEditing ? 'edit' : 'duplicate'}:${productIdToLoad}`;
    if (!product || !productIdToLoad || initializedForSource.current === sourceKey) return;
    initializedForSource.current = sourceKey;
    const productFormData = {
      name: isEditing || product.name.endsWith(' (Copy)') ? product.name : `${product.name} (Copy)`,
      description: product.description || '',
      price: product.price,
      compareAtPrice: product.compareAtPrice || 0,
      status: product.status as ProductInputStatus,
      channel: product.channel as ProductInputChannel,
      preOrder: product.preOrder,
      preOrderNotice: product.preOrderNotice || '',
      variants: product.variants?.length ? product.variants.map(v => ({
        ...(isEditing ? { id: v.id } : {}),
        sku: v.sku,
        inventory: v.inventory,
        price: v.price || 0,
        color: v.color || '',
        size: v.size || '',
      })) : makeDefaultFormData().variants,
      images: product.images?.length ? [...product.images].sort((a,b) => a.displayOrder - b.displayOrder).map(img => ({
        ...(isEditing ? { id: img.id } : {}),
        url: img.url,
        altText: img.altText || '',
        displayOrder: img.displayOrder,
      })) : [],
      customizationOptions: (product.customizationOptions || []).map((option, index) => ({
        ...option,
        ...(isEditing ? {} : { id: `${option.id}-copy-${Date.now()}-${index}` }),
      })),
      categoryIds: product.categories || [],
    };
    setFormData(productFormData);
  }, [product, productIdToLoad, isEditing]);

  const applyTemplate = (templateId: string) => {
    const template = PRODUCT_TEMPLATES.find((entry) => entry.id === templateId);
    if (!template) return;
    setFormData({
      ...template.data,
      variants: template.data.variants.map((variant) => ({ ...variant })),
      images: [],
      customizationOptions: [],
      categoryIds: [],
    });
    localStorage.removeItem('storefront_product_draft');
    toast({ title: `${template.label} template loaded`, description: 'Review the values, add media, then commit when ready.' });
  };

  const resetBlank = () => {
    setFormData(makeDefaultFormData());
    localStorage.removeItem('storefront_product_draft');
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    // Basic validation
    if (!formData.name.trim()) {
      toast({ title: "Validation Error", description: "Product name is required.", variant: "destructive" });
      return;
    }
    
    if (formData.price < 0) {
      toast({ title: "Validation Error", description: "Price cannot be negative.", variant: "destructive" });
      return;
    }

    const invalidVariant = formData.variants.find((variant) =>
      !variant.sku.trim() ||
      !Number.isInteger(variant.inventory) ||
      variant.inventory < 0 ||
      (variant.price !== undefined && variant.price < 0)
    );
    if (invalidVariant) {
      toast({ title: 'Validation Error', description: 'Every variant needs a SKU, whole-number inventory, and a non-negative price.', variant: 'destructive' });
      return;
    }
    const normalizedSkus = formData.variants.map((variant) => variant.sku.trim().toLowerCase());
    if (new Set(normalizedSkus).size !== normalizedSkus.length) {
      toast({ title: 'Validation Error', description: 'Variant SKUs must be unique within a product.', variant: 'destructive' });
      return;
    }
    const invalidCustomization = formData.customizationOptions.find((option) =>
      !option.label.trim() ||
      (option.type === 'select' && (!option.choices?.length || (option.defaultValue && !option.choices.includes(option.defaultValue)))) ||
      (option.type === 'text' && option.maxLength !== undefined && (option.maxLength < 1 || option.maxLength > 200))
    );
    if (invalidCustomization) {
      toast({ title: 'Validation Error', description: 'Customization fields need a label; select fields need choices and a valid default.', variant: 'destructive' });
      return;
    }

    const payload = {
      ...formData,
      variants: formData.variants.map(v => ({
        ...v,
        sku: v.sku.trim(),
      }))
    };
    
    if (isEditing && id) {
      updateProduct.mutate({ productId: id, data: payload as any }, {
        onSuccess: (res) => {
          queryClient.setQueryData(['product', id], res);
          queryClient.invalidateQueries({ queryKey: getListAdminProductsQueryKey() });
          toast({ title: "Product Updated", description: "Changes saved to catalog." });
          setLocation('/admin/products');
        },
        onError: (err: any) => {
          toast({ title: "Update Failed", description: err.message, variant: "destructive" });
        }
      });
    } else {
      createProduct.mutate({ data: payload as any }, {
        onSuccess: (res) => {
          localStorage.removeItem('storefront_product_draft');
          queryClient.invalidateQueries({ queryKey: getListAdminProductsQueryKey() });
          toast({ title: "Product Created", description: "Added to catalog." });
          setLocation(`/admin/products/${res.id}`); // Or list
        },
        onError: (err: any) => {
          toast({ title: "Creation Failed", description: err.message, variant: "destructive" });
        }
      });
    }
  };

  const handleDuplicate = () => {
    if (!id) return;
    setLocation(`/admin/products/new?duplicate=${id}`);
  };

  if (isEditing && isProductLoading) return (
    <div className="p-8 flex items-center justify-center h-[50vh]">
      <div className="flex flex-col items-center gap-4 text-muted-foreground">
        <LayoutDashboard className="w-8 h-8 animate-pulse" />
        <span className="font-mono text-sm uppercase">Loading catalog entry...</span>
      </div>
    </div>
  );

  return (
    <div className="max-w-[1200px] mx-auto pb-24">
      {/* Top action bar sticky */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b mb-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => setLocation('/admin/products')} className="shrink-0 rounded-none border">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{isEditing ? formData.name || 'Untitled Product' : 'New Product Definition'}</h1>
            <div className="flex items-center gap-2 mt-1">
              {isEditing ? (
                <Badge variant={formData.status === ProductInputStatus.active ? 'default' : 'secondary'} className="font-mono text-[10px] uppercase py-0 leading-tight">
                  {formData.status}
                </Badge>
              ) : (
                <Badge variant="outline" className="font-mono text-[10px] uppercase py-0 leading-tight text-accent border-accent">Draft State</Badge>
              )}
              <span className="text-xs text-muted-foreground font-mono">
                {formData.variants.length} variant{formData.variants.length !== 1 ? 's' : ''} • {formData.images.length} asset{formData.images.length !== 1 ? 's' : ''}
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {isEditing && (
            <Button type="button" variant="outline" size="sm" onClick={handleDuplicate} className="font-mono text-xs uppercase hidden sm:flex">
              <Copy className="w-3 h-3 mr-2" /> Duplicate
            </Button>
          )}
          <Button 
            type="button" 
            variant="default" 
            size="default"
            disabled={createProduct.isPending || updateProduct.isPending} 
            onClick={() => handleSubmit()}
            className="font-mono text-sm uppercase px-8"
          >
            {createProduct.isPending || updateProduct.isPending ? 'Committing...' : isEditing ? 'Commit Changes' : 'Create Product'}
            <Save className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </div>

        {isNew && (
          <Card className="border-2 shadow-none rounded-none bg-muted/20 mb-8">
            <CardHeader className="pb-3">
              <CardTitle className="font-mono uppercase text-sm text-muted-foreground">Fast start</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Button type="button" variant="outline" onClick={resetBlank} className="font-mono text-xs uppercase">
                Start blank
              </Button>
              {PRODUCT_TEMPLATES.map((template) => (
                <Button key={template.id} type="button" variant="secondary" onClick={() => applyTemplate(template.id)} className="font-mono text-xs uppercase" title={template.description}>
                  Use {template.label}
                </Button>
              ))}
            </CardContent>
          </Card>
        )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Main Column */}
        <div className="lg:col-span-2 space-y-8">
          
          <Card className="border-2 shadow-none rounded-none">
            <CardHeader className="bg-muted/30 border-b pb-4">
              <CardTitle className="font-mono uppercase text-sm flex items-center text-muted-foreground">01. Core Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6 pt-6">
              <div className="space-y-2">
                <Label className="font-bold">Product Title <span className="text-destructive">*</span></Label>
                <Input 
                  value={formData.name} 
                  onChange={e => setFormData({...formData, name: e.target.value})} 
                  placeholder="e.g. Heavyweight Cotton Hoodie"
                  className="text-lg font-semibold h-12" 
                />
              </div>
              <div className="space-y-2">
                <Label className="font-bold">Description</Label>
                <Textarea 
                  value={formData.description} 
                  onChange={e => setFormData({...formData, description: e.target.value})} 
                  placeholder="Marketing copy, details, specs..."
                  className="h-40 font-sans resize-y" 
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 p-4 bg-muted/20 border border-muted">
                <div className="space-y-2">
                  <Label className="font-bold font-mono text-xs uppercase">Base Price (USD) <span className="text-destructive">*</span></Label>
                  <Input 
                    type="number" 
                    step="0.01" 
                    min="0"
                    value={formData.price} 
                    onChange={e => setFormData({...formData, price: parseFloat(e.target.value) || 0})} 
                    className="font-mono text-lg h-12" 
                  />
                  <p className="text-[10px] text-muted-foreground uppercase font-mono mt-1">Default for all variants</p>
                </div>
                <div className="space-y-2">
                  <Label className="font-bold font-mono text-xs uppercase">Compare At (USD)</Label>
                  <Input 
                    type="number" 
                    step="0.01" 
                    min="0"
                    value={formData.compareAtPrice || ''} 
                    onChange={e => setFormData({...formData, compareAtPrice: parseFloat(e.target.value) || 0})} 
                    className="font-mono text-lg h-12 text-muted-foreground line-through decoration-destructive" 
                  />
                  <p className="text-[10px] text-muted-foreground uppercase font-mono mt-1">Shows as original price</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 shadow-none rounded-none">
            <CardHeader className="bg-muted/30 border-b pb-4">
              <CardTitle className="font-mono uppercase text-sm flex items-center text-muted-foreground">02. Variant Matrix</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <ProductVariantsMatrix 
                variants={formData.variants} 
                onChange={(variants) => setFormData({ ...formData, variants })}
                baseSku={formData.name ? formData.name.substring(0,3).toUpperCase() : 'SKU'}
                basePrice={formData.price}
              />
            </CardContent>
          </Card>

          <Card className="border-2 shadow-none rounded-none">
            <CardHeader className="bg-muted/30 border-b pb-4">
              <CardTitle className="font-mono uppercase text-sm flex items-center text-muted-foreground">03. Assets & Customization</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-12">
              <ProductImagesBulk 
                images={formData.images}
                onChange={(images) => setFormData({ ...formData, images })}
              />
              
              <div className="border-t pt-8">
                <ProductCustomizations 
                  options={formData.customizationOptions}
                  onChange={(customizationOptions) => setFormData({ ...formData, customizationOptions })}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar Column */}
        <div className="space-y-6">
          <Card className="border-2 shadow-none rounded-none bg-card/50">
            <CardHeader className="pb-4">
              <CardTitle className="text-base">Distribution Logic</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              
              <div className="space-y-3">
                <Label className="font-bold text-xs uppercase tracking-wider text-muted-foreground">Catalog Status</Label>
                <Select value={formData.status} onValueChange={(val: any) => setFormData({...formData, status: val})}>
                  <SelectTrigger className="h-12 bg-background border-2 border-primary/20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ProductInputStatus.active}>
                      <div className="flex items-center"><Check className="w-4 h-4 mr-2 text-primary" /> Active in Catalog</div>
                    </SelectItem>
                    <SelectItem value={ProductInputStatus.disabled}>
                      <div className="flex items-center"><Archive className="w-4 h-4 mr-2 text-muted-foreground" /> Disabled (Draft/Archive)</div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-3">
                <Label className="font-bold text-xs uppercase tracking-wider text-muted-foreground">Visibility Channel</Label>
                <Select value={formData.channel} onValueChange={(val: any) => setFormData({...formData, channel: val})}>
                  <SelectTrigger className="h-12 bg-background border-2 border-primary/20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ProductInputChannel.all}>All Channels (B2B & B2C)</SelectItem>
                    <SelectItem value={ProductInputChannel.b2b}>B2B Wholesale Only</SelectItem>
                    <SelectItem value={ProductInputChannel.b2c}>B2C Retail Only <EyeOff className="w-3 h-3 inline ml-1 opacity-50" /></SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="p-4 border-2 border-dashed border-primary/20 bg-background space-y-4">
                <label className="flex items-start space-x-3 cursor-pointer">
                  <div className="mt-1">
                    <input 
                      type="checkbox" 
                      checked={formData.preOrder} 
                      onChange={e => setFormData({...formData, preOrder: e.target.checked})} 
                      className="w-5 h-5 rounded-none accent-primary border-2 border-primary" 
                    />
                  </div>
                  <div>
                    <span className="font-bold block">Enable Pre-order Mode</span>
                    <span className="text-xs text-muted-foreground block mt-1">Allows checkout even when inventory falls to 0.</span>
                  </div>
                </label>
                
                {formData.preOrder && (
                  <div className="space-y-2 pt-2 animate-in fade-in slide-in-from-top-2">
                    <Label className="text-xs uppercase font-mono text-accent font-bold">Customer Notice</Label>
                    <Input 
                      value={formData.preOrderNotice} 
                      onChange={e => setFormData({...formData, preOrderNotice: e.target.value})} 
                      placeholder="e.g. Expected to ship in 4-6 weeks"
                      className="border-accent/50 focus:border-accent"
                    />
                  </div>
                )}
              </div>

            </CardContent>
          </Card>

          {/* Quick Summary Box */}
          <Card className="border-none shadow-none bg-primary text-primary-foreground rounded-none">
            <CardContent className="p-6">
              <h4 className="font-mono text-xs uppercase text-primary-foreground/70 mb-4 tracking-widest">Entry Summary</h4>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between border-b border-primary-foreground/10 pb-2">
                  <dt className="opacity-80">Variants</dt>
                  <dd className="font-mono font-bold">{formData.variants.length}</dd>
                </div>
                <div className="flex justify-between border-b border-primary-foreground/10 pb-2">
                  <dt className="opacity-80">Total Inventory</dt>
                  <dd className="font-mono font-bold">{formData.variants.reduce((acc, v) => acc + (v.inventory || 0), 0)}</dd>
                </div>
                <div className="flex justify-between border-b border-primary-foreground/10 pb-2">
                  <dt className="opacity-80">Media Assets</dt>
                  <dd className="font-mono font-bold">{formData.images.length}</dd>
                </div>
                <div className="flex justify-between pb-1">
                  <dt className="opacity-80">Custom Fields</dt>
                  <dd className="font-mono font-bold">{formData.customizationOptions.length}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>

        </div>
      </div>
    </div>
  );
}
