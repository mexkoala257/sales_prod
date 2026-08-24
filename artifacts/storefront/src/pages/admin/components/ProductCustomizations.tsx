import { useState } from 'react';
import { Button, Input, Label } from '@/components/ui';
import { Settings2, Plus, Trash2, HelpCircle } from 'lucide-react';
import { CustomizationOption, CustomizationOptionType } from '@workspace/api-client-react';

interface ProductCustomizationsProps {
  options: CustomizationOption[];
  onChange: (options: CustomizationOption[]) => void;
}

export function ProductCustomizations({ options, onChange }: ProductCustomizationsProps) {
  const addOption = () => {
    onChange([
      ...options,
      {
        id: `opt-${Date.now()}`,
        type: CustomizationOptionType.text,
        label: 'New Option',
        required: false,
        helpText: '',
      }
    ]);
  };

  const updateOption = (index: number, updates: Partial<CustomizationOption>) => {
    const newOptions = [...options];
    newOptions[index] = { ...newOptions[index], ...updates };
    onChange(newOptions);
  };

  const removeOption = (index: number) => {
    const newOptions = [...options];
    newOptions.splice(index, 1);
    onChange(newOptions);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold flex items-center gap-2">
            <Settings2 className="w-5 h-5 text-muted-foreground" />
            Customization Fields
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            Define inputs for customers to personalize this product (e.g. engravings, team names).
          </p>
        </div>
        <Button type="button" onClick={addOption} variant="secondary" size="sm" className="font-mono text-xs uppercase">
          <Plus className="w-3 h-3 mr-2" /> Add Field
        </Button>
      </div>

      {options.length === 0 ? (
        <div className="border-2 border-dashed border-muted p-8 text-center bg-card/50 flex flex-col items-center justify-center">
          <p className="text-sm font-medium">No custom fields defined</p>
          <p className="text-xs text-muted-foreground mt-1 mb-4">Add fields for customer-provided personalization.</p>
          <Button type="button" onClick={addOption} variant="outline" size="sm">
            Add First Field
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          {options.map((opt, i) => (
            <div key={opt.id} className="border bg-card p-4 relative group">
              <div className="absolute right-4 top-4 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                <Button 
                  type="button" 
                  variant="destructive" 
                  size="icon" 
                  className="w-8 h-8" 
                  onClick={() => removeOption(i)}
                  title="Remove field"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mb-4">
                <div className="md:col-span-4 space-y-2">
                  <Label className="font-mono text-xs uppercase text-muted-foreground">Field Label</Label>
                  <Input 
                    value={opt.label} 
                    onChange={e => updateOption(i, { label: e.target.value })} 
                    placeholder="e.g. Engraving Text"
                    className="font-semibold"
                  />
                </div>
                <div className="md:col-span-3 space-y-2">
                  <Label className="font-mono text-xs uppercase text-muted-foreground">Input Type</Label>
                  <select 
                    className="flex h-10 w-full border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    value={opt.type}
                    onChange={e => updateOption(i, { type: e.target.value as CustomizationOptionType })}
                  >
                    <option value={CustomizationOptionType.text}>Text Input</option>
                    <option value={CustomizationOptionType.select}>Dropdown Select</option>
                  </select>
                </div>
                <div className="md:col-span-5 flex items-end pb-2 gap-6">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={opt.required} 
                      onChange={e => updateOption(i, { required: e.target.checked })} 
                      className="w-4 h-4 rounded-none accent-primary"
                    />
                    <span className="text-sm font-medium">Required</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 border-t pt-4">
                <div className="md:col-span-6 space-y-2">
                  <Label className="font-mono text-xs uppercase text-muted-foreground flex items-center gap-1">
                    Help Text <HelpCircle className="w-3 h-3 text-muted-foreground" />
                  </Label>
                  <Input 
                    value={opt.helpText || ''} 
                    onChange={e => updateOption(i, { helpText: e.target.value })} 
                    placeholder="e.g. Max 10 characters"
                    className="text-sm"
                  />
                </div>
                <div className="md:col-span-6 space-y-2">
                  <Label className="font-mono text-xs uppercase text-muted-foreground">Default value</Label>
                  <Input
                    value={opt.defaultValue || ''}
                    onChange={e => updateOption(i, { defaultValue: e.target.value || undefined })}
                    placeholder={opt.type === CustomizationOptionType.select ? 'Must match a choice below' : 'Optional pre-filled text'}
                    className="text-sm"
                  />
                </div>
                
                {opt.type === CustomizationOptionType.text ? (
                  <div className="md:col-span-12 space-y-2">
                    <Label className="font-mono text-xs uppercase text-muted-foreground">Max Length</Label>
                    <Input 
                      type="number" 
                      value={opt.maxLength || ''} 
                      onChange={e => updateOption(i, { maxLength: parseInt(e.target.value) || undefined })} 
                      placeholder="Optional"
                      className="font-mono text-sm"
                    />
                  </div>
                ) : (
                  <div className="md:col-span-12 space-y-2">
                    <Label className="font-mono text-xs uppercase text-muted-foreground">Choices (comma separated)</Label>
                    <Input 
                      value={opt.choices?.join(', ') || ''} 
                      onChange={e => {
                        const val = e.target.value;
                        const choices = val.split(',').map(s => s.trim()).filter(Boolean);
                        updateOption(i, { choices: val ? choices : undefined });
                      }} 
                      placeholder="Red, Blue, Green"
                      className="font-mono text-sm"
                    />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
