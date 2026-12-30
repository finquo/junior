"use client";

import {
	COUPON_ASSET_CONTENT_TYPES,
	COUPON_ASSET_MAX_SIZE,
	CouponAssetContentTypeZod,
	type couponAssetZod,
	getCouponAssetFileName,
} from "backend/config";
import {
	FileIcon,
	PenIcon,
	PlusIcon,
	TrashIcon,
	UploadIcon,
} from "lucide-react";
import { useState } from "react";
import { sileo as toast } from "sileo";
import type { z } from "zod";
import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
	Attachment,
	AttachmentAction,
	AttachmentActions,
	AttachmentContent,
	AttachmentDescription,
	AttachmentMedia,
	AttachmentTitle,
} from "@/components/ui/attachment";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	Field,
	FieldDescription,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { formatBytes } from "@/hooks/use-file-upload";
import { orpc } from "@/lib/api";

type Asset = z.infer<typeof couponAssetZod>;

function AddAssetDialog({
	usedSize,
	onAdd,
}: {
	usedSize: number;
	onAdd: (asset: Asset) => void;
}) {
	const [open, setOpen] = useState(false);
	const [title, setTitle] = useState("");
	const [description, setDescription] = useState("");
	const [uploading, setUploading] = useState(false);
	const remainingSize = Math.max(0, COUPON_ASSET_MAX_SIZE - usedSize);

	const upload = async (file: File | undefined) => {
		if (!file) return;

		const type = CouponAssetContentTypeZod.safeParse(file.type);
		if (!type.success) {
			toast.error({ title: "Only PDF, JPEG, PNG or WebP files" });
			return;
		}
		if (file.size > remainingSize) {
			toast.error({
				title: `Total files cannot exceed ${formatBytes(COUPON_ASSET_MAX_SIZE)} (${formatBytes(remainingSize)} left)`,
			});
			return;
		}

		setUploading(true);
		try {
			const { key, url } = await orpc.core.coupon.assetUploadUrl({
				contentType: type.data,
			});
			if (!url) throw new Error("No upload url");

			const res = await fetch(url, {
				method: "PUT",
				headers: { "Content-Type": type.data },
				body: file,
			});
			if (!res.ok) throw new Error(`Upload failed with status ${res.status}`);

			onAdd({
				key,
				title: title.trim(),
				description: description.trim() || undefined,
				contentType: type.data,
				size: file.size,
			});
			setTitle("");
			setDescription("");
			setOpen(false);
		} catch {
			toast.error({ title: "Could not upload the file" });
		}
		setUploading(false);
	};

	return (
		<AlertDialog
			open={open}
			onOpenChange={(next) => !uploading && setOpen(next)}
		>
			<AlertDialogTrigger asChild>
				<Button type="button" variant="outline" className="w-fit">
					<PlusIcon />
					Add asset
				</Button>
			</AlertDialogTrigger>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>Add an asset</AlertDialogTitle>
					<AlertDialogDescription>
						Fill the title first, then choose the file. It uploads right away.
					</AlertDialogDescription>
				</AlertDialogHeader>
				<FieldGroup>
					<Field>
						<FieldLabel htmlFor="asset-title">Title</FieldLabel>
						<Input
							id="asset-title"
							value={title}
							placeholder="Trading cards"
							disabled={uploading}
							onChange={(event) => setTitle(event.target.value)}
						/>
					</Field>
					<Field>
						<FieldLabel htmlFor="asset-description">Description</FieldLabel>
						<Textarea
							id="asset-description"
							value={description}
							disabled={uploading}
							onChange={(event) => setDescription(event.target.value)}
						/>
					</Field>
					<Field>
						<FieldLabel htmlFor="asset-file">File</FieldLabel>
						<Button
							type="button"
							variant="outline"
							className="w-fit"
							disabled={!title.trim() || uploading || remainingSize === 0}
							asChild
						>
							<label htmlFor="asset-file">
								{uploading ? <Spinner /> : <UploadIcon />}
								{uploading ? "Uploading" : "Choose file"}
							</label>
						</Button>
						<input
							id="asset-file"
							type="file"
							className="sr-only"
							accept={COUPON_ASSET_CONTENT_TYPES.join(",")}
							disabled={!title.trim() || uploading || remainingSize === 0}
							onChange={(event) => {
								upload(event.target.files?.[0]);
								event.target.value = "";
							}}
						/>
						<FieldDescription>
							PDF, JPEG, PNG or WebP · {formatBytes(remainingSize)} of{" "}
							{formatBytes(COUPON_ASSET_MAX_SIZE)} left across all files.
						</FieldDescription>
					</Field>
				</FieldGroup>
				<AlertDialogFooter>
					<AlertDialogCancel disabled={uploading}>Cancel</AlertDialogCancel>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}

function EditAssetDialog({
	asset,
	onClose,
	onSave,
}: {
	asset: Asset;
	onClose: () => void;
	onSave: (asset: Asset) => void;
}) {
	const [title, setTitle] = useState(asset.title);
	const [description, setDescription] = useState(asset.description ?? "");

	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Edit asset</DialogTitle>
					<DialogDescription>{getCouponAssetFileName(asset)}</DialogDescription>
				</DialogHeader>
				<FieldGroup>
					<Field>
						<FieldLabel htmlFor="edit-asset-title">Title</FieldLabel>
						<Input
							id="edit-asset-title"
							value={title}
							onChange={(event) => setTitle(event.target.value)}
						/>
					</Field>
					<Field>
						<FieldLabel htmlFor="edit-asset-description">
							Description
						</FieldLabel>
						<Textarea
							id="edit-asset-description"
							value={description}
							onChange={(event) => setDescription(event.target.value)}
						/>
					</Field>
				</FieldGroup>
				<DialogFooter>
					<DialogClose asChild>
						<Button type="button" variant="outline">
							Cancel
						</Button>
					</DialogClose>
					<Button
						type="button"
						disabled={!title.trim()}
						onClick={() => {
							onSave({
								...asset,
								title: title.trim(),
								description: description.trim() || undefined,
							});
							onClose();
						}}
					>
						Save
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

/** The files a coupon sends to its buyers: a list of attachments with edit and delete, plus an add dialog. */
export function CouponAssets({
	value,
	onChange,
	disabled,
}: {
	value: Asset[];
	onChange: (assets: Asset[]) => void;
	disabled?: boolean;
}) {
	const [editing, setEditing] = useState<number>();
	const editingAsset = editing === undefined ? undefined : value[editing];
	const usedSize = value.reduce((sum, asset) => sum + asset.size, 0);

	return (
		<div className="flex flex-col gap-3">
			{value.map((asset, index) => (
				<Attachment key={asset.key} size="lg" className="w-full">
					<AttachmentMedia>
						<FileIcon />
					</AttachmentMedia>
					<AttachmentContent>
						<AttachmentTitle>{asset.title}</AttachmentTitle>
						<AttachmentDescription>
							{asset.description ? `${asset.description} · ` : ""}
							{getCouponAssetFileName(asset)} · {formatBytes(asset.size)}
						</AttachmentDescription>
					</AttachmentContent>
					<AttachmentActions>
						<AttachmentAction
							type="button"
							aria-label={`Edit ${asset.title}`}
							disabled={disabled}
							onClick={() => setEditing(index)}
						>
							<PenIcon />
						</AttachmentAction>
						<AttachmentAction
							type="button"
							variant="destructive"
							aria-label={`Remove ${asset.title}`}
							disabled={disabled}
							onClick={() => onChange(value.filter((_, i) => i !== index))}
						>
							<TrashIcon />
						</AttachmentAction>
					</AttachmentActions>
				</Attachment>
			))}
			<AddAssetDialog
				usedSize={usedSize}
				onAdd={(asset) => onChange([...value, asset])}
			/>
			{editing !== undefined && editingAsset && (
				<EditAssetDialog
					asset={editingAsset}
					onClose={() => setEditing(undefined)}
					onSave={(saved) =>
						onChange(value.map((item, i) => (i === editing ? saved : item)))
					}
				/>
			)}
		</div>
	);
}
