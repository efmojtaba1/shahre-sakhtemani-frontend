# Admin Form Field Layout Patterns

## Product Form Sale Type Layouts

### Wholesale Mode
When `saleType === "wholesale"`, the form uses a two-column grid:
- **Left column**: Empty (spacer)
- **Right column**: Two vertically stacked fields
  1. "نوع عرضه" (Sale Type selector)
  2. "مقادیر قابل سفارش" (Wholesale quantities)

### Retail Mode
When `saleType === "retail"`, a single column is used:
- **Column width**: Full width
- **Content**: "نوع عرضه" selector (خرده‌فروشی/عمده‌فروشی buttons)

## React Grid Pattern

```jsx
<div className="grid min-w-0 grid-cols-1 gap-2 lg:grid-cols-2 lg:gap-3">
  {/* Left column - empty spacer */}
  <div className="hidden lg:block lg:col-span-1" />
  
  {/* Right column - stacked fields */}
  <div className="min-w-0 space-y-1.5 lg:col-span-1">
    {/* Field 1 */}
    <div>...</div>
    {/* Field 2 */}
    <div>...</div>
  </div>
</div>
```

## Key Classes

- `lg:grid-cols-2` - Two columns on desktop
- `lg:col-span-1` - Each column takes 50% width on desktop
- `hidden lg:block` - Hidden on mobile, shown on desktop (spacer)
- `space-y-1.5` - Vertical spacing between fields

## Verification Commands

```bash
# TypeScript check
npx tsc --noEmit

# ESLint check
npx eslint components/organisms/admin/AdminProductForm.tsx

# Git diff for review
git diff --cached
```