import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label, Textarea } from '@/components/ui';
import type { ServiceSiteContent } from '@workspace/api-client-react';
import { Plus, Trash2 } from 'lucide-react';

function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function ServiceSiteEditor({
  value,
  onChange,
}: {
  value: ServiceSiteContent;
  onChange: (next: ServiceSiteContent) => void;
}) {
  const content: ServiceSiteContent = value || {};
  const hours = content.hours || [];
  const services = content.services || [];
  const pricingGroups = content.pricingGroups || [];

  const patch = (updates: Partial<ServiceSiteContent>) => {
    onChange({ ...content, ...updates });
  };

  return (
    <div className="space-y-6">
      {/* ── Contact, Location & Hours ───────────────────────────────────── */}
      <Card className="rounded-none shadow-sm">
        <CardHeader>
          <CardTitle>Clinic Contact, Location & Hours</CardTitle>
          <p className="text-sm text-muted-foreground">Shown in the header, hero contact link, and footer.</p>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Address Line 1</Label>
              <Input
                value={content.addressLine1 || ''}
                onChange={(e) => patch({ addressLine1: e.target.value || null })}
                placeholder="5201 S Solberg Ave, Suite 105"
                className="rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label>Address Line 2</Label>
              <Input
                value={content.addressLine2 || ''}
                onChange={(e) => patch({ addressLine2: e.target.value || null })}
                placeholder="Sioux Falls, SD 57108"
                className="rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input
                value={content.phone || ''}
                onChange={(e) => patch({ phone: e.target.value || null })}
                placeholder="(605) 215-1579"
                className="rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                type="email"
                value={content.email || ''}
                onChange={(e) => patch({ email: e.target.value || null })}
                placeholder="megan.raelmt@mraemassage.com"
                className="rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label>Facebook URL</Label>
              <Input
                type="url"
                value={content.facebookUrl || ''}
                onChange={(e) => patch({ facebookUrl: e.target.value || null })}
                placeholder="https://www.facebook.com/mRaeMassage"
                className="rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label>Instagram URL (optional)</Label>
              <Input
                type="url"
                value={content.instagramUrl || ''}
                onChange={(e) => patch({ instagramUrl: e.target.value || null })}
                placeholder="https://instagram.com/..."
                className="rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label>Hero Secondary Button Label</Label>
              <Input
                value={content.heroSecondaryCtaLabel || ''}
                onChange={(e) => patch({ heroSecondaryCtaLabel: e.target.value || null })}
                placeholder="Contact Us"
                className="rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label>Hero Secondary Button Link</Label>
              <Input
                value={content.heroSecondaryCtaHref || ''}
                onChange={(e) => patch({ heroSecondaryCtaHref: e.target.value || null })}
                placeholder="tel:16052151579"
                className="rounded-none font-mono"
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>Favicon URL (optional)</Label>
              <Input
                value={content.faviconUrl || ''}
                onChange={(e) => patch({ faviconUrl: e.target.value || null })}
                placeholder="/brands/mrae/favicon.png"
                className="rounded-none font-mono"
              />
            </div>
          </div>

          <div className="space-y-3 border-t pt-4">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium">Business Hours</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-none"
                onClick={() => patch({ hours: [...hours, { days: '', hours: '', note: null }] })}
              >
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                Add Hours Row
              </Button>
            </div>
            {hours.length === 0 && (
              <p className="text-xs text-muted-foreground">No hours added yet.</p>
            )}
            <div className="space-y-2">
              {hours.map((row, idx) => (
                <div key={idx} className="grid gap-2 border p-3 md:grid-cols-[1fr_1fr_1fr_auto]">
                  <Input
                    value={row.days}
                    onChange={(e) => {
                      const next = hours.map((h, i) => (i === idx ? { ...h, days: e.target.value } : h));
                      patch({ hours: next });
                    }}
                    placeholder="Monday – Friday"
                    className="rounded-none"
                  />
                  <Input
                    value={row.hours}
                    onChange={(e) => {
                      const next = hours.map((h, i) => (i === idx ? { ...h, hours: e.target.value } : h));
                      patch({ hours: next });
                    }}
                    placeholder="9am – 7:30pm"
                    className="rounded-none"
                  />
                  <Input
                    value={row.note || ''}
                    onChange={(e) => {
                      const next = hours.map((h, i) => (i === idx ? { ...h, note: e.target.value || null } : h));
                      patch({ hours: next });
                    }}
                    placeholder="Optional note (e.g. by appointment only)"
                    className="rounded-none"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="rounded-none text-muted-foreground hover:text-destructive"
                    onClick={() => patch({ hours: hours.filter((_, i) => i !== idx) })}
                    aria-label="Remove hours row"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── About / Meet the Practitioner ───────────────────────────────── */}
      <Card className="rounded-none shadow-sm">
        <CardHeader>
          <CardTitle>About / Meet the Practitioner</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Section Eyebrow / Heading</Label>
              <Input
                value={content.aboutHeading || ''}
                onChange={(e) => patch({ aboutHeading: e.target.value || null })}
                placeholder="Meet your Therapist"
                className="rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label>Practitioner Name</Label>
              <Input
                value={content.aboutName || ''}
                onChange={(e) => patch({ aboutName: e.target.value || null })}
                placeholder="Megan Ramirez"
                className="rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label>Role / Credentials</Label>
              <Input
                value={content.aboutRole || ''}
                onChange={(e) => patch({ aboutRole: e.target.value || null })}
                placeholder="Therapist and Owner"
                className="rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label>Portrait Image URL</Label>
              <Input
                value={content.aboutImageUrl || ''}
                onChange={(e) => patch({ aboutImageUrl: e.target.value || null })}
                placeholder="/brands/mrae/therapist.jpg"
                className="rounded-none font-mono"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Biography</Label>
            <Textarea
              value={content.aboutBio || ''}
              onChange={(e) => patch({ aboutBio: e.target.value || null })}
              rows={4}
              maxLength={2000}
              className="rounded-none"
            />
          </div>
        </CardContent>
      </Card>

      {/* ── Services ────────────────────────────────────────────────────── */}
      <Card className="rounded-none shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle>Services</CardTitle>
            <p className="text-sm text-muted-foreground">Displayed in the dark services band on the homepage.</p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-none"
            onClick={() =>
              patch({
                services: [...services, { id: uid('svc'), title: '', description: '' }],
              })
            }
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Add Service
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Section Heading</Label>
              <Input
                value={content.servicesHeading || ''}
                onChange={(e) => patch({ servicesHeading: e.target.value || null })}
                placeholder="Services"
                className="rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label>Book Button Label</Label>
              <Input
                value={content.servicesCtaLabel || ''}
                onChange={(e) => patch({ servicesCtaLabel: e.target.value || null })}
                placeholder="Book"
                className="rounded-none"
              />
            </div>
          </div>

          <div className="space-y-3">
            {services.map((service, idx) => (
              <div key={service.id || idx} className="space-y-3 border p-4">
                <div className="flex items-center gap-3">
                  <Input
                    value={service.title}
                    onChange={(e) => {
                      const next = services.map((s, i) => (i === idx ? { ...s, title: e.target.value } : s));
                      patch({ services: next });
                    }}
                    placeholder="Service name (e.g. Swedish)"
                    className="rounded-none font-medium"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="rounded-none text-muted-foreground hover:text-destructive"
                    onClick={() => patch({ services: services.filter((_, i) => i !== idx) })}
                    aria-label="Remove service"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <Textarea
                  value={service.description}
                  onChange={(e) => {
                    const next = services.map((s, i) => (i === idx ? { ...s, description: e.target.value } : s));
                    patch({ services: next });
                  }}
                  placeholder="Describe this treatment..."
                  rows={2}
                  className="rounded-none"
                />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* ── Pricing Guide ───────────────────────────────────────────────── */}
      <Card className="rounded-none shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle>Pricing Guide</CardTitle>
            <p className="text-sm text-muted-foreground">Group durations and rates into clear pricing columns.</p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-none"
            onClick={() =>
              patch({
                pricingGroups: [
                  ...pricingGroups,
                  { id: uid('price'), title: '', note: null, items: [{ label: '', price: '' }] },
                ],
              })
            }
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Add Pricing Group
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Section Heading</Label>
            <Input
              value={content.pricingHeading || ''}
              onChange={(e) => patch({ pricingHeading: e.target.value || null })}
              placeholder="Pricing Guide"
              className="rounded-none"
            />
          </div>

          <div className="space-y-4">
            {pricingGroups.map((group, gIdx) => (
              <div key={group.id || gIdx} className="space-y-3 border p-4">
                <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
                  <Input
                    value={group.title}
                    onChange={(e) => {
                      const next = pricingGroups.map((g, i) => (i === gIdx ? { ...g, title: e.target.value } : g));
                      patch({ pricingGroups: next });
                    }}
                    placeholder="Group title (e.g. Massage)"
                    className="rounded-none font-medium"
                  />
                  <Input
                    value={group.note || ''}
                    onChange={(e) => {
                      const next = pricingGroups.map((g, i) =>
                        i === gIdx ? { ...g, note: e.target.value || null } : g,
                      );
                      patch({ pricingGroups: next });
                    }}
                    placeholder="Optional note (e.g. Please Call to Book)"
                    className="rounded-none"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="rounded-none text-muted-foreground hover:text-destructive"
                    onClick={() => patch({ pricingGroups: pricingGroups.filter((_, i) => i !== gIdx) })}
                    aria-label="Remove pricing group"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                <div className="space-y-2 pl-2">
                  {group.items.map((item, iIdx) => (
                    <div key={iIdx} className="grid gap-2 md:grid-cols-[1fr_140px_auto]">
                      <Input
                        value={item.label}
                        onChange={(e) => {
                          const next = pricingGroups.map((g, gi) =>
                            gi === gIdx
                              ? {
                                  ...g,
                                  items: g.items.map((it, ii) =>
                                    ii === iIdx ? { ...it, label: e.target.value } : it,
                                  ),
                                }
                              : g,
                          );
                          patch({ pricingGroups: next });
                        }}
                        placeholder="60 Minute Massage"
                        className="rounded-none"
                      />
                      <Input
                        value={item.price || ''}
                        onChange={(e) => {
                          const next = pricingGroups.map((g, gi) =>
                            gi === gIdx
                              ? {
                                  ...g,
                                  items: g.items.map((it, ii) =>
                                    ii === iIdx ? { ...it, price: e.target.value || null } : it,
                                  ),
                                }
                              : g,
                          );
                          patch({ pricingGroups: next });
                        }}
                        placeholder="$90.00"
                        className="rounded-none font-mono"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="rounded-none text-muted-foreground hover:text-destructive"
                        onClick={() => {
                          const next = pricingGroups.map((g, gi) =>
                            gi === gIdx ? { ...g, items: g.items.filter((_, ii) => ii !== iIdx) } : g,
                          );
                          patch({ pricingGroups: next });
                        }}
                        aria-label="Remove price row"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="rounded-none"
                    onClick={() => {
                      const next = pricingGroups.map((g, gi) =>
                        gi === gIdx ? { ...g, items: [...g.items, { label: '', price: '' }] } : g,
                      );
                      patch({ pricingGroups: next });
                    }}
                  >
                    <Plus className="mr-1.5 h-3.5 w-3.5" />
                    Add Price Row
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* ── Appointments / Booking Page ─────────────────────────────────── */}
      <Card className="rounded-none shadow-sm">
        <CardHeader>
          <CardTitle>Appointments Page (/appointments)</CardTitle>
          <p className="text-sm text-muted-foreground">
            Embed Acuity / Squarespace Scheduling, Cal.com, or any HTTPS booking widget. Swap this URL anytime when migrating schedulers.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Booking Page Heading</Label>
              <Input
                value={content.bookingPageTitle || ''}
                onChange={(e) => patch({ bookingPageTitle: e.target.value || null })}
                placeholder="Book an appointment."
                className="rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label>Booking Embed URL (HTTPS)</Label>
              <Input
                type="url"
                value={content.bookingEmbedUrl || ''}
                onChange={(e) => patch({ bookingEmbedUrl: e.target.value || null })}
                placeholder="https://app.squarespacescheduling.com/schedule.php?owner=..."
                className="rounded-none font-mono"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Booking Page Subtitle</Label>
            <Textarea
              value={content.bookingPageSubtitle || ''}
              onChange={(e) => patch({ bookingPageSubtitle: e.target.value || null })}
              placeholder="If you need a time that is not listed feel free to call or message me."
              rows={2}
              className="rounded-none"
            />
          </div>
          <div className="space-y-2">
            <Label>Optional Booking Notice Banner</Label>
            <Input
              value={content.bookingNotice || ''}
              onChange={(e) => patch({ bookingNotice: e.target.value || null })}
              placeholder="e.g. Payment is due in person at the time of your appointment."
              className="rounded-none"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
