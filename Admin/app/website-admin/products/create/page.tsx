"use client";

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useWebsiteContext } from '@/config/WebsiteContext';
import {
  websiteAdminApi,
  WebsiteCategory,
  WebsiteProductOption,
  WebsiteProductVariant,
  WebsiteProductImage,
} from '@/lib/api/websiteAdmin';
import {
  ArrowLeft,
  Package,
  Plus,
  Trash2,
  Image as ImageIcon,
  Sparkles,
  Layers,
  Check,
  Globe,
  Sliders,
  Upload,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { showToast } from '@/lib/toast';

function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function ProductFormPage() {
  const router = useRouter();
  const params = useParams();
  const productId = params?.id as string | undefined;
  const isEditing = Boolean(productId);

  const { activeWebsite } = useWebsiteContext();
  const [categories, setCategories] = useState<WebsiteCategory[]>([]);
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);

  // Form Fields
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [isSlugTouched, setIsSlugTouched] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const [brand, setBrand] = useState('');
  const [description, setDescription] = useState('');
  const [basePrice, setBasePrice] = useState<number>(0);
  const [compareAtPrice, setCompareAtPrice] = useState<number | ''>('');
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [status, setStatus] = useState<'DRAFT' | 'ACTIVE' | 'ARCHIVED'>('DRAFT');
  const [isVisible, setIsVisible] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');

  // Specifications JSON Key-Value pairs
  const [specifications, setSpecifications] = useState<Array<{ key: string; value: string }>>([
    { key: '', value: '' },
  ]);

  // Options State (e.g. Option: "Taper", Values: ["10°", "15°"])
  const [options, setOptions] = useState<Array<{ name: string; values: string[] }>>([]);
  const [newOptName, setNewOptName] = useState('');
  const [newOptValuesStr, setNewOptValuesStr] = useState('');

  // Variants State
  const [variants, setVariants] = useState<WebsiteProductVariant[]>([]);

  // Gallery Images State
  const [images, setImages] = useState<WebsiteProductImage[]>([]);
  const [newImageUrl, setNewImageUrl] = useState('');

  useEffect(() => {
    async function loadCategoriesAndProduct() {
      if (!activeWebsite) return;
      try {
        const catRes = await websiteAdminApi.getCategories(activeWebsite.id);
        setCategories(catRes.flat || []);

        if (productId) {
          setLoading(true);
          const prod = await websiteAdminApi.getProductById(productId);
          if (prod) {
            setTitle(prod.title || '');
            setSlug(prod.slug || '');
            if (prod.slug) {
              setIsSlugTouched(true);
            }
            setCategoryId(prod.categoryId || '');
            setBrand(prod.brand || '');
            setDescription(prod.description || '');
            setBasePrice(Number(prod.basePrice || 0));
            setCompareAtPrice(prod.compareAtPrice ? Number(prod.compareAtPrice) : '');
            setSku(prod.sku || '');
            setBarcode(prod.barcode || '');
            setStatus(prod.status || 'DRAFT');
            setIsVisible(Boolean(prod.isVisible));
            setIsFeatured(Boolean(prod.isFeatured));
            setSeoTitle(prod.seoTitle || '');
            setSeoDescription(prod.seoDescription || '');

            if (prod.specifications) {
              const specPairs = Object.entries(prod.specifications).map(([k, v]) => ({
                key: k,
                value: String(v),
              }));
              setSpecifications(specPairs.length > 0 ? specPairs : [{ key: '', value: '' }]);
            }

            if (prod.options) {
              setOptions(
                prod.options.map((o) => ({
                  name: o.name,
                  values: o.values.map((v) => v.value),
                }))
              );
            }

            if (prod.variants) {
              setVariants(prod.variants);
            }

            if (prod.images) {
              setImages(prod.images);
            }
          }
        }
      } catch (err) {
        console.error('Failed to load product form data:', err);
      } finally {
        setLoading(false);
      }
    }

    loadCategoriesAndProduct();
  }, [activeWebsite, productId]);

  // Specification Handler
  const addSpecPair = () => setSpecifications((prev) => [...prev, { key: '', value: '' }]);
  const updateSpecPair = (index: number, field: 'key' | 'value', val: string) => {
    setSpecifications((prev) => {
      const next = [...prev];
      next[index][field] = val;
      return next;
    });
  };
  const removeSpecPair = (index: number) => setSpecifications((prev) => prev.filter((_, i) => i !== index));

  // Option & Variant Matrix Generator
  const handleAddOption = () => {
    if (!newOptName.trim() || !newOptValuesStr.trim()) return;
    const valuesArray = newOptValuesStr.split(',').map((v) => v.trim()).filter(Boolean);
    if (valuesArray.length === 0) return;

    const newOption = { name: newOptName.trim(), values: valuesArray };
    const updatedOptions = [...options, newOption];
    setOptions(updatedOptions);
    setNewOptName('');
    setNewOptValuesStr('');

    // Generate cartesian product variants matrix
    generateVariantMatrix(updatedOptions);
  };

  const handleRemoveOption = (index: number) => {
    const updatedOptions = options.filter((_, i) => i !== index);
    setOptions(updatedOptions);
    generateVariantMatrix(updatedOptions);
  };

  const generateVariantMatrix = (currentOptions: Array<{ name: string; values: string[] }>) => {
    if (currentOptions.length === 0) {
      setVariants([]);
      return;
    }

    // Cartesian product helper
    const cartesian = (args: string[][]): string[][] => {
      const r: string[][] = [];
      const max = args.length - 1;
      function helper(arr: string[], i: number) {
        for (let j = 0, l = args[i].length; j < l; j++) {
          const a = [...arr, args[i][j]];
          if (i === max) r.push(a);
          else helper(a, i + 1);
        }
      }
      helper([], 0);
      return r;
    };

    const valueArrays = currentOptions.map((o) => o.values);
    const combinations = cartesian(valueArrays);

    const generatedVariants: WebsiteProductVariant[] = combinations.map((combo, idx) => {
      const optValuesMap: Record<string, string> = {};
      currentOptions.forEach((opt, oIdx) => {
        optValuesMap[opt.name] = combo[oIdx];
      });

      const comboTitle = `${title || 'Product'} - ${combo.join(' / ')}`;
      const comboSku = `${sku || 'SKU'}-${combo.join('-').toLowerCase().replace(/[^a-z0-9]/g, '')}`;

      return {
        title: comboTitle,
        sku: comboSku,
        price: basePrice || 0,
        compareAtPrice: compareAtPrice !== '' ? Number(compareAtPrice) : null,
        isAvailable: true,
        optionValues: optValuesMap,
      };
    });

    setVariants(generatedVariants);
  };

  // Image Gallery Handlers & MinIO Object Storage
  const [uploadingImage, setUploadingImage] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingImage(true);
      const res = await websiteAdminApi.uploadStorageImage(file, 'products');
      const isPrimary = images.length === 0;

      setImages((prev) => [
        ...prev,
        {
          url: res.url,
          imageKey: res.key,
          sortOrder: prev.length,
          isPrimary,
        },
      ]);
      showToast.success('Image uploaded to MinIO storage');
    } catch (err: any) {
      showToast.error(err?.message || 'Failed to upload image to MinIO');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleAddImage = () => {
    if (!newImageUrl.trim()) return;
    const isPrimary = images.length === 0;
    setImages((prev) => [
      ...prev,
      {
        url: newImageUrl.trim(),
        sortOrder: prev.length,
        isPrimary,
      },
    ]);
    setNewImageUrl('');
  };

function extractMinioKey(url?: string, imageKey?: string | null): string | null {
  if (imageKey && imageKey.trim()) return imageKey.trim();
  if (!url) return null;

  if (url.includes('/i-mag/')) {
    const parts = url.split('/i-mag/');
    if (parts.length > 1 && parts[1]) {
      return parts[1];
    }
  }

  const match = url.match(/(products\/[^\s\?#]+|categories\/[^\s\?#]+)/);
  if (match && match[1]) {
    return match[1];
  }

  return null;
}

  const handleRemoveImage = async (index: number) => {
    const targetImg = images[index];
    const keyToDelete = extractMinioKey(targetImg.url, targetImg.imageKey);

    if (keyToDelete) {
      try {
        await websiteAdminApi.deleteStorageImage(keyToDelete);
        showToast.success('Image deleted from MinIO storage');
      } catch (err: any) {
        showToast.error(`MinIO storage deletion failed: ${err?.message || 'Error'}. Image kept in UI.`);
        return;
      }
    }

    setImages((prev) => {
      const filtered = prev.filter((_, i) => i !== index);
      if (targetImg.isPrimary && filtered.length > 0) {
        filtered[0].isPrimary = true;
      }
      return filtered;
    });
  };

  const handleSetPrimaryImage = (index: number) => {
    setImages((prev) =>
      prev.map((img, i) => ({
        ...img,
        isPrimary: i === index,
      }))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWebsite || !title) return;

    try {
      setSaving(true);

      // Build Specifications JSON
      const specsJson: Record<string, string> = {};
      specifications.forEach((s) => {
        if (s.key.trim() && s.value.trim()) {
          specsJson[s.key.trim()] = s.value.trim();
        }
      });

      // Form payload
      const payload: Partial<any> = {
        websiteId: activeWebsite.id,
        categoryId: categoryId || null,
        title,
        slug: slug || title.toLowerCase().replace(/[^a-z0-9]/g, '-'),
        description: description || null,
        specifications: Object.keys(specsJson).length > 0 ? specsJson : null,
        brand: brand || null,
        basePrice: Number(basePrice),
        compareAtPrice: compareAtPrice !== '' ? Number(compareAtPrice) : null,
        sku: sku || null,
        barcode: barcode || null,
        status,
        isVisible,
        isFeatured,
        seoTitle: seoTitle || null,
        seoDescription: seoDescription || null,
        options: options.map((opt, i) => ({
          name: opt.name,
          position: i,
          values: opt.values.map((v, j) => ({ value: v, position: j })),
        })),
        variants: (variants.length > 0
          ? variants
          : [
              {
                title: 'Default Title',
                sku: sku || `SKU-${Date.now().toString().slice(-6)}`,
                price: Number(basePrice) || 0,
                compareAtPrice: compareAtPrice !== '' ? Number(compareAtPrice) : null,
                isAvailable: true,
                optionValues: {},
              },
            ]
        ).map((v) => ({
          ...v,
          price: Number(v.price) || 0,
          compareAtPrice:
            v.compareAtPrice !== undefined && v.compareAtPrice !== null && (v.compareAtPrice as any) !== ''
              ? Number(v.compareAtPrice)
              : null,
        })),
        images,
      };

      if (isEditing && productId) {
        await websiteAdminApi.updateProduct(productId, payload);
        showToast.success('Product updated successfully');
      } else {
        await websiteAdminApi.createProduct(payload);
        showToast.success('Product published successfully');
      }

      router.push('/website-admin/products');
    } catch (err: any) {
      showToast.error(err?.message || 'Failed to save product');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-sm text-slate-400 font-medium">Loading product form...</div>;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-7xl mx-auto font-sans pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-3">
          <Link href="/website-admin/products">
            <Button variant="ghost" size="sm" className="h-9 w-9 p-0 rounded-xl">
              <ArrowLeft className="h-5 w-5 text-slate-600" />
            </Button>
          </Link>
          <div>
            <h1 className="text-xl font-black text-slate-900 flex items-center gap-2 tracking-tight">
              <Package className="h-6 w-6 text-indigo-600" />
              {isEditing ? 'Edit Product Catalog Entry' : 'Create New Product'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Configure product details, specifications, option matrix, SKUs, and media gallery.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/website-admin/products">
            <Button type="button" variant="ghost" className="font-bold text-slate-600">
              Cancel
            </Button>
          </Link>
          <Button
            type="submit"
            disabled={saving}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl gap-2 shadow-md shadow-indigo-600/20"
          >
            <Check className="h-4 w-4" />
            {saving ? 'Saving...' : isEditing ? 'Update Product' : 'Publish Product'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Main Product Details & Variants */}
        <div className="lg:col-span-2 space-y-6">
          {/* General Information */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">General Information</h2>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Product Title *</Label>
              <Input
                placeholder="Enter product name"
                value={title}
                onChange={(e) => {
                  const newTitle = e.target.value;
                  setTitle(newTitle);
                  if (!isSlugTouched) {
                    setSlug(generateSlug(newTitle));
                  }
                }}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">Slug (URL Handle)</Label>
                <Input
                  placeholder="Enter product slug"
                  value={slug}
                  onChange={(e) => {
                    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                    setIsSlugTouched(true);
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">Brand / Manufacturer</Label>
                <Input
                  placeholder="Enter brand name"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Full Description</Label>
              <textarea
                placeholder="Enter product description..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[120px]"
              />
            </div>
          </div>

          {/* Pricing & SKU */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">Pricing & Identification</h2>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">Base Selling Price (₹) *</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="Enter base price"
                  value={basePrice}
                  onChange={(e) => setBasePrice(Number(e.target.value))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">Compare-at Price (₹)</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="Enter compare-at price"
                  value={compareAtPrice}
                  onChange={(e) => setCompareAtPrice(e.target.value ? Number(e.target.value) : '')}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">Primary SKU</Label>
                <Input
                  placeholder="Enter SKU"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">Barcode / EAN</Label>
                <Input
                  placeholder="Enter barcode"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Key-Value Specifications Builder */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">Technical Specifications</h2>
              <Button type="button" variant="outline" size="sm" onClick={addSpecPair} className="h-8 text-xs font-bold gap-1">
                <Plus className="h-3.5 w-3.5" />
                Add Field
              </Button>
            </div>

            <div className="space-y-2">
              {specifications.map((spec, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Input
                    placeholder="Enter specification name"
                    value={spec.key}
                    onChange={(e) => updateSpecPair(idx, 'key', e.target.value)}
                    className="w-1/2"
                  />
                  <Input
                    placeholder="Enter value"
                    value={spec.value}
                    onChange={(e) => updateSpecPair(idx, 'value', e.target.value)}
                    className="w-1/2"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeSpecPair(idx)}
                    className="h-9 w-9 p-0 text-slate-400 hover:text-rose-600 rounded-lg flex-shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          {/* Options & Variants Matrix Builder */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Layers className="h-5 w-5 text-indigo-600" />
                Option & SKU Matrix Variations
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Add product options to auto-generate matrix SKU combinations.
              </p>
            </div>

            {/* Option Input Bar */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Option Name</Label>
                  <Input
                    placeholder="Enter option name"
                    value={newOptName}
                    onChange={(e) => setNewOptName(e.target.value)}
                    className="bg-white"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Values (Comma Separated)</Label>
                  <Input
                    placeholder="Enter option values (comma separated)"
                    value={newOptValuesStr}
                    onChange={(e) => setNewOptValuesStr(e.target.value)}
                    className="bg-white"
                  />
                </div>
              </div>
              <Button
                type="button"
                onClick={handleAddOption}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs gap-1.5 h-9"
              >
                <Plus className="h-4 w-4" />
                Add Option & Re-Generate Variants Matrix
              </Button>
            </div>

            {/* Configured Options Badges */}
            {options.length > 0 && (
              <div className="space-y-2 pt-2">
                <Label className="text-xs font-bold text-slate-800">Active Product Options:</Label>
                <div className="flex flex-wrap gap-2">
                  {options.map((opt, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2 bg-indigo-50 border border-indigo-100 px-3 py-1.5 rounded-xl text-xs font-semibold text-indigo-900"
                    >
                      <span>
                        <strong>{opt.name}:</strong> {opt.values.join(', ')}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveOption(i)}
                        className="text-indigo-400 hover:text-rose-600 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Generated Variants Table */}
            {variants.length > 0 && (
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <Label className="text-xs font-bold text-slate-900">
                  Generated Variants ({variants.length}):
                </Label>

                <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 font-bold uppercase text-slate-500">
                        <th className="py-2.5 px-3">Variant Combination</th>
                        <th className="py-2.5 px-3">SKU</th>
                        <th className="py-2.5 px-3">Price (₹)</th>
                        <th className="py-2.5 px-3">Available</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {variants.map((varItem, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="py-2.5 px-3 font-bold text-slate-800">{varItem.title}</td>
                          <td className="py-2.5 px-3 font-mono text-slate-500">
                            <Input
                              value={varItem.sku || ''}
                              onChange={(e) => {
                                const val = e.target.value;
                                setVariants((prev) => {
                                  const next = [...prev];
                                  next[idx].sku = val;
                                  return next;
                                });
                              }}
                              className="h-7 text-xs font-mono"
                            />
                          </td>
                          <td className="py-2.5 px-3">
                            <Input
                              type="number"
                              step="0.01"
                              value={varItem.price}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setVariants((prev) => {
                                  const next = [...prev];
                                  next[idx].price = val;
                                  return next;
                                });
                              }}
                              className="h-7 text-xs w-28 font-bold"
                            />
                          </td>
                          <td className="py-2.5 px-3">
                            <input
                              type="checkbox"
                              checked={varItem.isAvailable ?? true}
                              onChange={(e) => {
                                const val = e.target.checked;
                                setVariants((prev) => {
                                  const next = [...prev];
                                  next[idx].isAvailable = val;
                                  return next;
                                });
                              }}
                              className="h-4 w-4 text-indigo-600 rounded"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right 1 Column: Category, Status, Image Gallery, SEO */}
        <div className="space-y-6">
          {/* Organization & Category */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">Organization</h2>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Category Assignment</Label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
              >
                <option value="">Uncategorized</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.parentId ? `└─ ${c.name}` : c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Publishing Status</Label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-slate-900"
              >
                <option value="DRAFT">Draft</option>
                <option value="ACTIVE">Active (Published)</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isVisible}
                  onChange={(e) => setIsVisible(e.target.checked)}
                  className="h-4 w-4 text-indigo-600 rounded"
                />
                Visible on Storefront Search
              </label>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="h-4 w-4 text-indigo-600 rounded"
                />
                Feature on Website Homepage
              </label>
            </div>
          </div>

          {/* Media Gallery Manager */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <ImageIcon className="h-5 w-5 text-indigo-600" />
                Product Images
              </span>
              <span className="text-xs text-slate-400 font-normal">MinIO Object Storage</span>
            </h2>

            {/* Upload File Input Button */}
            <div className="space-y-3">
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-indigo-200 hover:border-indigo-500 bg-indigo-50/50 hover:bg-indigo-50 rounded-2xl cursor-pointer transition-colors group">
                <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center px-4">
                  {uploadingImage ? (
                    <>
                      <Loader2 className="h-8 w-8 text-indigo-600 animate-spin mb-2" />
                      <p className="text-xs font-bold text-indigo-900">Uploading to MinIO Storage...</p>
                    </>
                  ) : (
                    <>
                      <div className="p-2.5 bg-white rounded-xl shadow-xs group-hover:scale-105 transition-transform mb-2">
                        <Upload className="h-5 w-5 text-indigo-600" />
                      </div>
                      <p className="text-xs font-bold text-indigo-900">
                        Click to Upload Product Image
                      </p>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        JPG, PNG, or WEBP (Max 10MB)
                      </p>
                    </>
                  )}
                </div>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileUpload}
                  disabled={uploadingImage}
                  className="hidden"
                />
              </label>

              {/* Optional external URL fallback */}
              <div className="pt-2">
                <details className="text-[11px] text-slate-500 cursor-pointer">
                  <summary className="font-semibold hover:text-indigo-600">Optionally add image via external URL</summary>
                  <div className="flex gap-2 pt-2">
                    <Input
                      placeholder="Enter external image URL..."
                      value={newImageUrl}
                      onChange={(e) => setNewImageUrl(e.target.value)}
                      className="text-xs h-8 bg-white"
                    />
                    <Button type="button" onClick={handleAddImage} className="bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs h-8 px-3">
                      Add URL
                    </Button>
                  </div>
                </details>
              </div>
            </div>

            {/* Uploaded Images Grid */}
            {images.length > 0 && (
              <div className="grid grid-cols-2 gap-3 pt-2">
                {images.map((img, idx) => (
                  <div
                    key={idx}
                    className={`relative rounded-2xl overflow-hidden border ${
                      img.isPrimary ? 'border-indigo-600 ring-2 ring-indigo-600/30' : 'border-slate-200'
                    } bg-slate-50 group transition-all`}
                  >
                    <img src={img.url} alt="Gallery item" className="h-28 w-full object-cover" />
                    <div className="p-2 bg-white flex items-center justify-between text-[10px] font-bold border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => handleSetPrimaryImage(idx)}
                        className={`${img.isPrimary ? 'text-indigo-600 font-extrabold' : 'text-slate-400 hover:text-slate-700'}`}
                      >
                        {img.isPrimary ? '★ Primary' : 'Make Primary'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx)}
                        className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                        title="Delete image from storage"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SEO Metadata */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-600" />
              SEO Meta Tags
            </h2>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">SEO Page Title</Label>
              <Input
                placeholder="Enter SEO title"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Meta Description</Label>
              <textarea
                placeholder="Enter meta description..."
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[70px]"
              />
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
