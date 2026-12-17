/** Shapes shared by the media library's server actions and its screens. */
export type LibraryItem = {
  id: string;
  url: string;
  name: string;
  originalName: string;
  alt: string;
  width: number;
  height: number;
  bytes: number;
  folderId: string | null;
  position: number;
  uploaderName: string | null;
  createdAt: string;
  usedIn: { label: string; href: string }[];
  canEdit: boolean;
  mine: boolean;
};

export type LibraryFolder = { id: string; name: string; count: number };

export type LibraryPermissions = {
  reorder: boolean;
  manageFolders: boolean;
  deleteFolders: boolean;
  deleteMedia: boolean;
};

export type LibraryData = { items: LibraryItem[]; folders: LibraryFolder[]; unsorted: number; permissions: LibraryPermissions };

export type LibraryResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };
