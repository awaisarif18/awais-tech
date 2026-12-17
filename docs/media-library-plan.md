# Media library and "Continue reading": plan

Two features for the studio:

1. A proper media library: upload many photos at once, keep their file names, rename them one by one or together, organise them in folders, and pick from the library anywhere the editor needs an image.
2. A "Continue reading" card at the end of every post.

## What exists today

- **Media page** (`/studio/media`): a grid of every image with alt text, Copy URL and Delete. You can pick several files to upload, but there are no names, folders, search or progress list.
- **Images keep no name.** Each file is saved as `/media/2026/12/<random id>.webp`. The original file name only shows in the activity log.
- **In the editor**, the Image button only uploads a new file (or you paste or drop one). Picking an existing image from the library only works for the cover image and the profile photo, in a small grid with no search.
- **Permissions:** writers can edit and delete their own uploads, while editors and admins can edit and delete any image. Nobody can delete an image that a post uses.
- **Disk:** the VM has 32 GB free. Every image is converted to WebP and resized to at most 2400 px, so most photos end up at 150–500 KB.

## Decisions for you (my recommendation first)

1. **Who can rename, move and edit alt text?**
   - **Recommended:** writers can do this for their own uploads, and editors and admins for any image. Only admins delete.
   - Or: everyone can rename and move any image, and only admins delete.
2. **Folders inside folders?**
   - **Recommended: one level for now** ("Awais", "Web adventures", "Clients"). It's easier to keep tidy, and adding subfolders later doesn't need any changes to existing images.
   - Or: nested folders from the start.
3. **Should the name appear in the image's web address?**
   - **Recommended: yes, fixed at upload.** `IMG_2034.jpg` becomes `/media/2026/12/img-2034-k3j9.webp`, and `awais-k2-summit.jpg` becomes `/media/2026/12/awais-k2-summit-8fd2.webp`. Descriptive file names help Google Images. Renaming later changes the name in the library, but not the address, because posts that already use the image would break.
   - Or: keep random addresses and use names only inside the studio.
4. **The same photo uploaded twice.**
   - **Recommended:** detect it (by file contents) and reuse the existing image, telling you "already in the library (Awais folder)".
   - Or: always save a new copy.

The plan assumes the recommended answers.

## Permissions after this change

| | Writer | Editor | Admin |
|---|---|---|---|
| Upload (many at once) | yes | yes | yes |
| Use any library image in a post | yes | yes | yes |
| Rename, edit alt text, move to a folder | own uploads | any | any |
| Change the order inside a folder | own uploads | any | any |
| Create and rename folders | no | yes | yes |
| Delete a folder (its images move to "Unsorted") | no | no | yes |
| Delete images | no | no | yes, only if no post uses them |

Today writers can delete their own uploads. This plan removes that, as you asked.

## Part 1: media library

### Data (migration `0004_media_library`)

- **New `media_folders` table:** id, name (unique), position (for ordering the folder list), created_by, created_at.
- **New columns on `media`:**
  - `name`: the display name, from the file name
  - `original_name`: the file name as uploaded
  - `folder_id`: empty means "Unsorted"; deleting a folder sets this back to empty, so images are never deleted with a folder
  - `position`: the order inside a folder
  - `sha256`: a fingerprint of the uploaded file, used to spot duplicates
- **Existing images:** the migration fills in their names from the activity log, which recorded each original file name at upload. Any it can't find get "Image" plus the date.

### Uploading

- **Where:** drag files anywhere onto the Media page, or click **Upload**. This replaces the current upload button.
- **Destination:** files go into the folder you're viewing.
- **Queue:** a panel lists each file as it goes: waiting, uploading, done, "already in library", or failed with the reason. Files upload one at a time so the server stays responsive. Up to 100 files per batch, 10 MB each.
- **Name:** comes from the file name: the extension goes, `_` and `-` become spaces, and extra spaces are trimmed. `awais_k2-summit.jpg` becomes "awais k2 summit". The original name is kept too.
- **Formats:** JPG, PNG, WebP, AVIF and GIF work. iPhone HEIC photos don't (the image library can't read them), so the queue says "export as JPG" for those.
- **Alt text:** starts empty and shows a "Missing alt" badge. Alt text describes the image for screen readers and Google, which is a different job from the name, so it isn't copied from it.

### The Media page

- **Folder sidebar:** All images, Unsorted, then your folders with how many images each holds. **New folder** sits at the bottom, and dragging folders reorders them.
- **Toolbar:**
  - search (name, alt text, original file name)
  - filters: "Missing alt", "Not used in any post", "Uploaded by me"
  - sort: newest, oldest, name, or "Custom order"
  - grid view or list view
- **Selecting images:**
  - **Selecting:** tick boxes on each image, Shift-click to select a range, or **Select all** in the current view.
  - **Move to folder:** for the selected images.
  - **Rename:** type a base name such as "K2 trip" to get "K2 trip 1", "K2 trip 2" and so on.
  - **Delete:** for admins only, and it skips images a post still uses, saying which.
- **Arranging:**
  - drag an image onto a folder in the sidebar to move it
  - in "Custom order", drag images to reorder them inside a folder
- **List view, for renaming many at once:** one row per image with a thumbnail, plus editable name and alt text. Change as many as you like, then click **Save all**.
- **Image details**, opened by clicking an image:
  - a large preview
  - name, alt text and folder
  - original file name, size, dimensions, who uploaded it and when
  - **Used in** (the posts that use it, linked) and **Copy URL**
  - **Delete**, for admins only, and only when unused
- **Footer:** total images and disk space used.

### Picking from the library in the editor

The same library opens as a dialog wherever an image is needed:

- **Image button in the toolbar:** the dialog has two tabs. **Library** has the folder sidebar, search and grid; **Upload** takes new files, which land in a folder you choose (the last one you used is remembered).
  - Choosing an image inserts it at the cursor.
  - You can choose several to insert in order.
  - Inserted images take the library's alt text, which you can still change for that post.
- **Cover image** (Post tab) and **profile photo:** the same dialog replaces the small grids.
- **Pasting or dropping an image** into the editor still uploads it straight away, into the last used folder.

### Server checks

- Every rule in the permissions table is checked on the server, not only hidden in the page.
- Folder and image actions are written to the activity log (upload, rename, move, delete, and folder created, renamed or deleted).
- Backups don't change. `media/` is copied to Object Storage nightly, and the backup never deletes, so an image an admin deletes stays in the backup.

## Part 2: "Continue reading"

- **In the editor's Post tab:** a **Continue reading** field to search and choose one live post. Writers and editors can both set it. On a live post, the change waits with the other edits until **Update live post**, like everything else.
- **On the public post:** a card after the author box and before the "Want this working on your own data?" section, showing the cover, title, excerpt and reading time, with a link to the post.
- **When nothing is chosen, or the chosen post was unpublished:** the card shows the newest live post that shares a tag, otherwise the newest live post. A post never suggests itself, so no post ends without one. The link also adds an internal link, which helps SEO.
- **Data:** a `next_post_id` column on posts (in migration `0004`). If that post is deleted, the column empties and the automatic pick takes over.

## Steps

1. Migration `0004`: folders, media columns, filling in names, `next_post_id`.
2. Server: upload with name, fingerprint and folder; actions to rename, move, reorder and delete (one or many); folder actions; the new permissions.
3. Media page: sidebar, toolbar, upload queue, grid and list views, image details.
4. Library dialog, used for body images, the cover and the profile photo.
5. "Continue reading" field, card and automatic pick.
6. CI smoke checks, then deploy after a manual backup, like phase 2.

## Verification

1. Lint, types and the production build pass. CI passes on a fresh database, and the migration runs on a copy of the live data.
2. **Local, admin and writer accounts:**
   - Upload 30 files at once. Names come from the file names, the queue shows progress, and uploading the same file again says "already in library".
   - HEIC and non-images fail with a clear message, and a file over 10 MB is refused.
   - Create "Awais" and "Web adventures", move images by dragging and through the menu, and reorder inside a folder.
   - Rename one image, rename 5 with a base name, and edit 10 names at once in list view.
   - A writer can upload and rename their own images, but not other people's, and sees no Delete button. Calling the delete action directly is refused too.
   - An admin can't delete an image that a post uses, and deleting a folder keeps its images.
   - In the editor, insert 3 images from the library into a post, with their alt text filled in, and pick the cover from the same dialog.
   - "Continue reading": a chosen post shows. With nothing chosen, a post with a shared tag shows, and after unpublishing the chosen post the automatic pick replaces it.
3. No sideways scroll at 375px on the Media page and in the dialog. Clean console.
4. **Live:** upload a batch from your phone and your PC into folders, and use them in the first real post.

## As built (17 Dec 2026)

Built with the recommended answers. Differences from the plan above:

- **Only editors and admins change the custom order** inside a folder. Writers rename, move and edit alt text on their own uploads. Reordering a folder moves everyone's images, so writers don't get it.
- **Folders are reordered with ↑ and ↓ buttons**, not by dragging. Images are still dragged onto folders and between each other.
- **The library loads in the browser** (up to 5,000 images) and filters, searches and sorts there, so switching folders is instant.
- **Images in use also count profile photos and pending edits** to live posts, so neither can be deleted by mistake.
- **Images are inserted in the order you click them.**
