"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { api } from "@/lib/api"
import { showToast } from "@/lib/toast"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2, Check } from "lucide-react"

interface SubCategory {
  id: string
  name: string
  description: string | null
}

interface Category {
  id: string
  name: string
  description: string | null
  subCategories: SubCategory[]
}

interface UserSelection {
  categoryId: string
  subCategoryId: string
  hasZen: boolean
  hasOthers: boolean
}

export default function CategorySelectionPage() {
  const router = useRouter()
  const { isAuthenticated, user } = useAuth()
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [selections, setSelections] = useState<Map<string, { hasZen: boolean; hasOthers: boolean }>>(new Map())
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set())
  const [selectedSubCategories, setSelectedSubCategories] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login")
      return
    }
    fetchCategories()
    fetchUserSelections()
  }, [isAuthenticated, router])

  const fetchCategories = async () => {
    try {
      setLoading(true)
      const response = await api.get<Category[]>("/user-categories/categories")
      if (response.status === "success" && response.data) {
        setCategories(response.data)
      }
    } catch (error: any) {
      console.error("Failed to fetch categories:", error)
      showToast.error(error.message || "Failed to fetch categories")
    } finally {
      setLoading(false)
    }
  }

  const fetchUserSelections = async () => {
    try {
      const response = await api.get("/user-categories/selections")
      if (response.status === "success" && response.data) {
        const userSelections: any = response.data
        const newSelections = new Map<string, { hasZen: boolean; hasOthers: boolean }>()
        const newSelectedCategories = new Set<string>()
        const newSelectedSubCategories = new Set<string>()

        userSelections.forEach((selection: any) => {
          const key = `${selection.subCategoryId}`
          newSelections.set(key, {
            hasZen: selection.hasZen,
            hasOthers: selection.hasOthers,
          })
          newSelectedCategories.add(selection.categoryId)
          newSelectedSubCategories.add(selection.subCategoryId)
        })

        setSelections(newSelections)
        setSelectedCategories(newSelectedCategories)
        setSelectedSubCategories(newSelectedSubCategories)
      }
    } catch (error: any) {
      console.error("Failed to fetch user selections:", error)
    }
  }

  const handleCategoryToggle = (categoryId: string) => {
    const newSelectedCategories = new Set(selectedCategories)
    const newSelectedSubCategories = new Set(selectedSubCategories)
    const category = categories.find((cat) => cat.id === categoryId)

    if (newSelectedCategories.has(categoryId)) {
      // Deselect category and all its subcategories
      newSelectedCategories.delete(categoryId)
      if (category) {
        category.subCategories.forEach((subCat) => {
          newSelectedSubCategories.delete(subCat.id)
          selections.delete(subCat.id)
        })
      }
    } else {
      // Select category
      newSelectedCategories.add(categoryId)
    }

    setSelectedCategories(newSelectedCategories)
    setSelectedSubCategories(newSelectedSubCategories)
    setSelections(new Map(selections))
  }

  const handleSubCategoryToggle = (categoryId: string, subCategoryId: string) => {
    const newSelectedSubCategories = new Set(selectedSubCategories)
    const newSelections = new Map(selections)

    if (newSelectedSubCategories.has(subCategoryId)) {
      // Deselect subcategory
      newSelectedSubCategories.delete(subCategoryId)
      newSelections.delete(subCategoryId)
    } else {
      // Select subcategory
      newSelectedSubCategories.add(subCategoryId)
      newSelections.set(subCategoryId, { hasZen: false, hasOthers: false })
    }

    setSelectedSubCategories(newSelectedSubCategories)
    setSelections(newSelections)
  }

  const handleZenToggle = (subCategoryId: string) => {
    const newSelections = new Map(selections)
    const current = newSelections.get(subCategoryId) || { hasZen: false, hasOthers: false }
    newSelections.set(subCategoryId, { ...current, hasZen: !current.hasZen })
    setSelections(newSelections)
  }

  const handleOthersToggle = (subCategoryId: string) => {
    const newSelections = new Map(selections)
    const current = newSelections.get(subCategoryId) || { hasZen: false, hasOthers: false }
    newSelections.set(subCategoryId, { ...current, hasOthers: !current.hasOthers })
    setSelections(newSelections)
  }

  const handleSave = async () => {
    try {
      setSaving(true)
      const selectionsArray: UserSelection[] = []

      selectedSubCategories.forEach((subCategoryId) => {
        const selection = selections.get(subCategoryId)
        if (selection && (selection.hasZen || selection.hasOthers)) {
          const subCategory = categories
            .flatMap((cat) => cat.subCategories)
            .find((sub) => sub.id === subCategoryId)
          if (subCategory) {
            const category = categories.find((cat) =>
              cat.subCategories.some((sub) => sub.id === subCategoryId)
            )
            if (category) {
              selectionsArray.push({
                categoryId: category.id,
                subCategoryId,
                hasZen: selection.hasZen,
                hasOthers: selection.hasOthers,
              })
            }
          }
        }
      })

      const response = await api.post("/user-categories/selections", { selections: selectionsArray })
      if (response.status === "success") {
        showToast.success("Category selections saved successfully")
        router.push("/profile")
      }
    } catch (error: any) {
      console.error("Failed to save selections:", error)
      showToast.error(error.message || "Failed to save selections")
    } finally {
      setSaving(false)
    }
  }

  if (!isAuthenticated) {
    return null
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-2xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold mb-2">Select Your Categories</h1>
          <p className="text-gray-600">
            Choose categories, subcategories, and specify Zen or Others experience
          </p>
        </div>

        <div className="space-y-4 mb-6">
          {categories.map((category) => {
            const isCategorySelected = selectedCategories.has(category.id)
            const categorySubCategories = category.subCategories.filter((sub) =>
              isCategorySelected || selectedSubCategories.has(sub.id)
            )

            return (
              <Card key={category.id} className="overflow-hidden">
                <CardHeader
                  className="cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => handleCategoryToggle(category.id)}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-5 h-5 border-2 rounded flex items-center justify-center ${
                        isCategorySelected
                          ? "bg-blue-600 border-blue-600"
                          : "border-gray-300"
                      }`}
                    >
                      {isCategorySelected && <Check className="h-3 w-3 text-white" />}
                    </div>
                    <CardTitle className="text-lg">{category.name}</CardTitle>
                  </div>
                </CardHeader>

                {isCategorySelected && categorySubCategories.length > 0 && (
                  <CardContent className="pt-0">
                    <div className="space-y-4 pl-8">
                      {categorySubCategories.map((subCategory) => {
                        const isSubCategorySelected = selectedSubCategories.has(subCategory.id)
                        const selection = selections.get(subCategory.id) || {
                          hasZen: false,
                          hasOthers: false,
                        }

                        return (
                          <div key={subCategory.id} className="space-y-2">
                            <div
                              className="flex items-center gap-3 cursor-pointer hover:bg-gray-50 p-2 rounded"
                              onClick={() => handleSubCategoryToggle(category.id, subCategory.id)}
                            >
                              <div
                                className={`w-4 h-4 border-2 rounded flex items-center justify-center ${
                                  isSubCategorySelected
                                    ? "bg-blue-600 border-blue-600"
                                    : "border-gray-300"
                                }`}
                              >
                                {isSubCategorySelected && (
                                  <Check className="h-2.5 w-2.5 text-white" />
                                )}
                              </div>
                              <span className="font-medium">{subCategory.name}</span>
                            </div>

                            {isSubCategorySelected && (
                              <div className="pl-7 space-y-2">
                                <div
                                  className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-2 rounded"
                                  onClick={() => handleZenToggle(subCategory.id)}
                                >
                                  <div
                                    className={`w-4 h-4 border-2 rounded flex items-center justify-center ${
                                      selection.hasZen
                                        ? "bg-red-600 border-red-600"
                                        : "border-gray-300"
                                    }`}
                                  >
                                    {selection.hasZen && (
                                      <Check className="h-2.5 w-2.5 text-white" />
                                    )}
                                  </div>
                                  <span>Zen</span>
                                </div>
                                <div
                                  className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-2 rounded"
                                  onClick={() => handleOthersToggle(subCategory.id)}
                                >
                                  <div
                                    className={`w-4 h-4 border-2 rounded flex items-center justify-center ${
                                      selection.hasOthers
                                        ? "bg-red-600 border-red-600"
                                        : "border-gray-300"
                                    }`}
                                  >
                                    {selection.hasOthers && (
                                      <Check className="h-2.5 w-2.5 text-white" />
                                    )}
                                  </div>
                                  <span>Others</span>
                                </div>
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </CardContent>
                )}
              </Card>
            )
          })}
        </div>

        <div className="sticky bottom-4 bg-white p-4 rounded-lg shadow-lg border">
          <Button
            onClick={handleSave}
            disabled={saving}
            className="w-full bg-red-600 hover:bg-red-700 text-white"
            size="lg"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              "Finish"
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
