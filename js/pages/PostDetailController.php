<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Post;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PostDetailController extends Controller
{
    /**
     * نمایش اطلاعات یک آگهی
     */
    public function show($postId)
    {
        $post = Post::with(['category', 'city', 'neighborhood'])->find($postId);
        
        if (!$post) {
            return response()->json([
                'status' => 404,
                'success' => false,
                'message' => 'Post not found',
            ], 404);
        }
        
        // pics
        $pics = [];
        if (is_array($post->pics)) {
            foreach ($post->pics as $idx => $pic) {
                $pics[] = [
                    'filename' => basename($pic['original'] ?? $pic),
                    'path' => $pic['original'] ?? $pic,
                    '_id' => (string) ($pic['_id'] ?? ($idx + 1)),
                ];
            }
        }
        
        // dynamicFields
        // $dynamicFields = [];
        // if (is_array($post->category_fields)) {
            // foreach ($post->category_fields as $field) {
                // $dynamicFields[] = [
                    // 'name' => $field['name'] ?? '',
                    // 'slug' => $field['slug'] ?? '',
                    // 'description' => $field['description'] ?? '',
                    // 'type' => $field['type'] ?? 'text',
                    // 'required' => $field['required'] ?? false,
                    // '_id' => $field['_id'] ?? uniqid(),
                    // 'data' => $field['data'] ?? null,
                // ];
            // }
        // }
$dynamicFields = [];

if (is_array($post->category_fields)) {
    foreach ($post->category_fields as $slug => $value) {

        // پاک‌سازی slug
        $cleanSlug = trim(str_replace(' ', '', str_replace('ي', 'ی', $slug)));

        // دریافت اطلاعات فیلد از دیتابیس
        $dbField = DB::table('product_fields')
            ->where('slug', $cleanSlug)
            ->first();

        // ساخت خروجی نهایی
        $dynamicFields[] = [
            'name'        => $dbField->name        ?? '',
            'slug'        => $cleanSlug,
            'description' => $dbField->description ?? '',
            'type'        => $dbField->type        ?? 'text',
            'required'    => isset($dbField->required)
                                ? (bool)$dbField->required
                                : false,
            '_id'         => $dbField->id ?? uniqid(),

            // مقدار واقعی کاربر
            'data'        => $value,
        ];
    }
}


        // breadcrumbs
        $breadcrumbs = $this->buildBreadcrumbs($post->category);

        // creator از جدول site_users
        $creator = DB::table('site_users')
            ->select('id', 'phone')
            ->where('id', $post->user_id)
            ->first();

        $response = [
            'status' => 200,
            'success' => true,
            'data' => [
                'post' => [
                    '_id' => (string) $post->id,
                    'title' => $post->title,
                    'description' => $post->description,
                    'map' => $post->map,
                    'city' => $post->city ? [
                        'id' => $post->city->id,
                        'name' => $post->city->name,
                        'slug' => $post->city->slug,
                        'popular' => (bool) $post->city->popular,
                        'province_id' => $post->city->province_id
                    ] : null,
                    'neighborhood' => $post->neighborhood ? [
                        'id' => $post->neighborhood->id,
                        'name' => $post->neighborhood->name,
                        'city_id' => $post->neighborhood->city_id
                    ] : null,
                    'price' => $post->price,
                    'exchange' => (bool) $post->exchange,
                    'pics' => $pics,
                    'category' => $post->category ? [
                        '_id' => (string) $post->category->id,
                        'title' => $post->category->title,
                        'slug' => $post->category->slug,
                        'description' => $post->category->description,
                        'parent' => $post->category->parent,
                        'productFields' => $post->category->productFields ?? [],
                        'filters' => $post->category->filters ?? [],
                        '__v' => 0
                    ] : null,
                    'creator' => $creator ? [
                        '_id' => (string) $creator->id,
                        'phone' => $creator->phone
                    ] : null,
                    'accepted' => (bool) $post->accepted,
                    'dynamicFields' => $dynamicFields,
                    'status' => $post->status ?? 'pending',
                    'createdAt' => $post->created_at->toIso8601String(),
                    'updatedAt' => $post->updated_at->toIso8601String(),
                    '__v' => 0,
                    'bookmarked' => false,
                    'note' => false,
                    'breadcrumbs' => $breadcrumbs,
                    'views' => $post->views ?? 0,
                ]
            ]
        ];

        return response()->json($response, 200);
    }

    private function buildBreadcrumbs($category)
    {
        $breadcrumbs = [];
        $current = $category;
        $levels = [];

        while ($current) {
            array_unshift($levels, [
                '_id' => (string) $current->id,
                'title' => $current->title ?? $current->name ?? '',
            ]);
            $current = $current->parent ?? null;
        }

        $keys = ['category', 'subCategory', 'subSubCategory'];
        foreach ($levels as $idx => $level) {
            if ($idx < 3) {
                $key = $keys[$idx];
            } else {
                $key = 'subSubCategory' . ($idx - 2);
            }
            $breadcrumbs[$key] = $level;
        }

        return $breadcrumbs;
    }
}
