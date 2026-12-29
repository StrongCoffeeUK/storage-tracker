# v0.10.0 development candidate

1. Keep main at v0.9.0. Extract this ZIP into OneDrive/ Copilot/Storage tracker/v0.10.0.
2. Upload application files (not this document) to GitHub develop only.
3. GitHub Pages from main will not show develop automatically. Use a separate preview deployment and preferably a separate Supabase test project before any live tests.
4. Do not run any SQL migration: none is included.
5. Test with disposable boxes and photos: select box A, select B, refresh and upload, return from labels; move item A to B; add item with photo; copy/move box photo; create item from photo in both modes; print 2+ labels; AI and backup.
6. Check browser console and Supabase policies if Storage copy or update is rejected. Do not weaken RLS to force success.
7. The AI usage panel only records usageMetadata if the Edge Function returns it, on this device only. It cannot show Google's actual remaining free-tier allowance.
8. Review and test before merging develop to main.
