"use client";

import React, { useEffect, useState } from 'react';
import { useWebsiteContext } from '@/config/WebsiteContext';
import { websiteAdminApi, WebsiteCategory } from '@/lib/api/websiteAdmin';
import {
  FolderTree,
  Plus,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  ChevronRight,
  ChevronDown,
  Image as ImageIcon,
  Search,
  Sparkles,
  Upload,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AppModal } from '@/components/ui/AppModal';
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

export default function CategoriesPage() {
  const { activeWebsite } = useWebsiteContext();
  const [categoriesTree, setCategoriesTree] = useState<WebsiteCategory[]>([]);
  const [flatCategories, setFlatCategories] = useState<WebsiteCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<WebsiteCategory | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [isSlugTouched, setIsSlugTouched] = useState(false);
  const [parentId, setParentId] = useState<string>('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [sortOrder, setSortOrder] = useState<number>(0);
  const [isVisible, setIsVisible] = useState(true);
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [saving, setSaving] = useState(false);

  // Delete State
  const [deleteModal, setDeleteModal] = useState<{ open: boolean; category: WebsiteCategory | null }>({
    open: false,
    category: null,
  });
  const [deleting, setDeleting] = useState(false);

  const loadCategories = async () => {
    if (!activeWebsite) return;
    try {
      setLoading(true);
      const res = await websiteAdminApi.getCategories(activeWebsite.id);
      setCategoriesTree(res.tree || []);
      setFlatCategories(res.flat || []);
      
      // Auto expand top level nodes
      const initialExpanded = new Set((res.tree || []).map((c) => c.id));
      setExpandedIds(initialExpanded);
    } catch (err) {
      console.error('Failed to load categories:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, [activeWebsite]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleOpenCreate = (parentCategory?: WebsiteCategory) => {
    setEditingCategory(null);
    setName('');
    setSlug('');
    setIsSlugTouched(false);
    setParentId(parentCategory ? parentCategory.id : '');
    setDescription('');
    setImageUrl('');
    setSortOrder(0);
    setIsVisible(true);
    setSeoTitle('');
    setSeoDescription('');
    setModalOpen(true);
  };

  const handleOpenEdit = (category: WebsiteCategory) => {
    setEditingCategory(category);
    setName(category.name);
    setSlug(category.slug);
    setIsSlugTouched(true);
    setParentId(category.parentId || '');
    setDescription(category.description || '');
    setImageUrl(category.imageUrl || '');
    setSortOrder(category.sortOrder);
    setIsVisible(category.isVisible);
    setSeoTitle(category.seoTitle || '');
    setSeoDescription(category.seoDescription || '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWebsite || !name) return;

    try {
      setSaving(true);
      const payload: Partial<WebsiteCategory> = {
        websiteId: activeWebsite.id,
        parentId: parentId || null,
        name,
        slug: slug || name.toLowerCase().replace(/[^a-z0-9]/g, '-'),
        description: description || null,
        imageUrl: imageUrl || null,
        sortOrder: Number(sortOrder),
        isVisible,
        seoTitle: seoTitle || null,
        seoDescription: seoDescription || null,
      };

      if (editingCategory) {
        await websiteAdminApi.updateCategory(editingCategory.id, payload);
        showToast.success('Category updated successfully');
      } else {
        await websiteAdminApi.createCategory(payload);
        showToast.success('Category created successfully');
      }

      setModalOpen(false);
      await loadCategories();
    } catch (err: any) {
      showToast.error(err?.message || 'Failed to save category');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisibility = async (category: WebsiteCategory) => {
    try {
      await websiteAdminApi.updateCategory(category.id, {
        isVisible: !category.isVisible,
      });
      showToast.success(`Category ${!category.isVisible ? 'published' : 'hidden'} successfully`);
      await loadCategories();
    } catch (err: any) {
      showToast.error(err?.message || 'Failed to update visibility');
    }
  };

  const handleDelete = async () => {
    if (!deleteModal.category) return;
    try {
      setDeleting(true);
      await websiteAdminApi.deleteCategory(deleteModal.category.id);
      showToast.success('Category deleted successfully');
      setDeleteModal({ open: false, category: null });
      await loadCategories();
    } catch (err: any) {
      showToast.error(err?.message || 'Failed to delete category');
    } finally {
      setDeleting(false);
    }
  };

  const renderCategoryRow = (category: WebsiteCategory, level = 0) => {
    const hasChildren = category.children && category.children.length > 0;
    const isExpanded = expandedIds.has(category.id);
    const productCount = category._count?.products || 0;

    return (
      <React.Fragment key={category.id}>
        <div
          className={`flex items-center justify-between py-3 px-4 border-b border-slate-100 hover:bg-slate-50/80 transition-colors ${
            level > 0 ? 'bg-slate-50/40' : ''
          }`}
          style={{ paddingLeft: `${Math.max(16, level * 28 + 16)}px` }}
        >
          <div className="flex items-center gap-3 min-w-0">
            {hasChildren ? (
              <button
                onClick={() => toggleExpand(category.id)}
                className="p-1 rounded-lg hover:bg-slate-200/60 text-slate-500 transition-colors"
              >
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4 text-slate-700" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-slate-700" />
                )}
              </button>
            ) : (
              <div className="w-6" />
            )}

            {category.imageUrl ? (
              <img
                src={category.imageUrl}
                alt={category.name}
                className="h-9 w-9 rounded-xl object-cover border border-slate-200 flex-shrink-0"
              />
            ) : (
              <div className="h-9 w-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 flex-shrink-0">
                <FolderTree className="h-4 w-4" />
              </div>
            )}

            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-slate-900 truncate">{category.name}</span>
                <span className="text-[11px] font-mono text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">
                  /{category.slug}
                </span>
                {!category.isVisible && (
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-100">
                    Hidden
                  </span>
                )}
              </div>
              {category.description && (
                <span className="text-xs text-slate-500 truncate max-w-md">{category.description}</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
              {productCount} {productCount === 1 ? 'Product' : 'Products'}
            </span>

            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleOpenCreate(category)}
                className="h-8 px-2 text-xs text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 rounded-lg gap-1"
                title="Add Child Subcategory"
              >
                <Plus className="h-3.5 w-3.5" />
                Child
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleToggleVisibility(category)}
                className="h-8 w-8 p-0 text-slate-500 hover:text-slate-700 rounded-lg"
                title={category.isVisible ? 'Hide Category' : 'Show Category'}
              >
                {category.isVisible ? <Eye className="h-4 w-4 text-emerald-600" /> : <EyeOff className="h-4 w-4 text-slate-400" />}
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleOpenEdit(category)}
                className="h-8 w-8 p-0 text-slate-600 hover:text-indigo-600 rounded-lg"
                title="Edit Category"
              >
                <Edit2 className="h-4 w-4" />
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDeleteModal({ open: true, category })}
                className="h-8 w-8 p-0 text-slate-400 hover:text-rose-600 rounded-lg"
                title="Delete Category"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {hasChildren && isExpanded && (
          <div className="divide-y divide-slate-100">
            {category.children!.map((child) => renderCategoryRow(child, level + 1))}
          </div>
        )}
      </React.Fragment>
    );
  };

  const filteredTree = categoriesTree.filter((cat) => {
    if (!searchTerm) return true;
    const matchSelf = cat.name.toLowerCase().includes(searchTerm.toLowerCase()) || cat.slug.includes(searchTerm.toLowerCase());
    const matchChild = cat.children?.some(
      (child) => child.name.toLowerCase().includes(searchTerm.toLowerCase()) || child.slug.includes(searchTerm.toLowerCase())
    );
    return matchSelf || matchChild;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2 tracking-tight">
            <FolderTree className="h-6 w-6 text-indigo-600" />
            Category Hierarchy & Tree Engine
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage multi-level category trees, parent-child relations, display ordering, and SEO metadata.
          </p>
        </div>

        <Button
          onClick={() => handleOpenCreate()}
          disabled={!activeWebsite}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl gap-2 shadow-md shadow-indigo-600/20"
        >
          <Plus className="h-4 w-4" />
          Add Top-Level Category
        </Button>
      </div>

      {/* Search Bar */}
      <div className="flex items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200/80">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 absolute left-3 top-3 text-slate-400" />
          <Input
            placeholder="Search categories by name or slug..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="text-xs font-semibold text-slate-500">
          Total Categories: <span className="font-bold text-slate-900">{flatCategories.length}</span>
        </div>
      </div>

      {/* Categories Tree View */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-sm text-slate-400 font-medium">Loading category tree...</div>
        ) : filteredTree.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-400">
            {searchTerm ? 'No categories matching search query.' : 'No categories created yet. Click "Add Top-Level Category" to start.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredTree.map((cat) => renderCategoryRow(cat, 0))}
          </div>
        )}
      </div>

      {/* Create / Edit Category Modal */}
      <AppModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editingCategory ? 'Edit Category' : 'Create New Category'}
        description="Configure category metadata, parent hierarchy, image, and search engine optimization."
        className="max-w-2xl sm:max-w-2xl bg-white border border-slate-200 shadow-2xl rounded-3xl p-6"
      >
        <form onSubmit={handleSave} className="space-y-4 pt-1">
          {/* Row 1: Name & Slug */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Category Name *</Label>
              <Input
                placeholder="Enter category name"
                value={name}
                onChange={(e) => {
                  const newName = e.target.value;
                  setName(newName);
                  if (!isSlugTouched) {
                    setSlug(generateSlug(newName));
                  }
                }}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Slug (URL Path)</Label>
              <Input
                placeholder="Enter category slug"
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                  setIsSlugTouched(true);
                }}
              />
            </div>
          </div>

          {/* Row 2: Parent Category & Banner Image URL */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Parent Category</Label>
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
              >
                <option value="">None (Top-Level Category)</option>
                {flatCategories
                  .filter((c) => c.id !== editingCategory?.id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.parentId ? `└─ ${c.name}` : c.name}
                    </option>
                  ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Banner Image</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="Image URL..."
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="text-xs"
                />
                <label className="flex items-center gap-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold px-3 py-2 rounded-xl text-xs cursor-pointer border border-indigo-200 transition-colors flex-shrink-0">
                  {uploadingImage ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  <span>{uploadingImage ? 'Uploading...' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        setUploadingImage(true);
                        const res = await websiteAdminApi.uploadStorageImage(file, 'categories');
                        setImageUrl(res.url);
                        showToast.success('Category banner uploaded to MinIO');
                      } catch (err: any) {
                        showToast.error(err?.message || 'Failed to upload category banner');
                      } finally {
                        setUploadingImage(false);
                        e.target.value = '';
                      }
                    }}
                    disabled={uploadingImage}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Row 3: Description */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-slate-700">Description (Optional)</Label>
            <textarea
              placeholder="Enter category description..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[70px]"
            />
          </div>

          {/* Row 4: Display Order & Storefront Visibility */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Display Order</Label>
              <Input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Storefront Visibility</Label>
              <div className="flex items-center gap-3 pt-2">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isVisible}
                    onChange={(e) => setIsVisible(e.target.checked)}
                    className="h-4 w-4 text-indigo-600 rounded"
                  />
                  Visible on Storefront
                </label>
              </div>
            </div>
          </div>

          {/* Row 5: SEO Metadata Section (2 columns) */}
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
              SEO & Search Engine Optimization
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-600">SEO Page Title</Label>
                <Input
                  placeholder="Enter SEO title"
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-600">SEO Meta Description</Label>
                <Input
                  placeholder="Enter SEO meta description"
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="pt-3 flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl"
            >
              {saving ? 'Saving...' : editingCategory ? 'Update Category' : 'Create Category'}
            </Button>
          </div>
        </form>
      </AppModal>

      {/* Delete Confirmation Modal */}
      <AppModal
        open={deleteModal.open}
        onOpenChange={(op: boolean) => setDeleteModal((prev) => ({ ...prev, open: op }))}
        title="Delete Category"
        description={`Are you sure you want to delete "${deleteModal.category?.name}"? Any child categories will be unassigned to top-level.`}
      >
        <div className="pt-3 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setDeleteModal({ open: false, category: null })}>
            Cancel
          </Button>
          <Button
            onClick={handleDelete}
            disabled={deleting}
            className="bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl"
          >
            {deleting ? 'Deleting...' : 'Confirm Delete'}
          </Button>
        </div>
      </AppModal>
    </div>
  );
}
