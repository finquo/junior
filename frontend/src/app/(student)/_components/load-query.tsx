"use client";

import {
	type DefaultError,
	type QueryKey,
	type UseQueryOptions,
	useQuery,
} from "@tanstack/react-query";
import { cn } from "cn";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "design/ui/empty";
import { Skeleton } from "design/ui/skeleton";
import { CircleAlertIcon, SearchXIcon } from "lucide-react";
import { Loader } from "./loader";

type EmptyType = "undefined" | "array-empty";

type LoadQueryProps<
	TQueryFnData = unknown,
	TData = unknown,
	TError = DefaultError,
	TQueryKey extends QueryKey = readonly unknown[],
> = {
	label: string;
	api: UseQueryOptions<TQueryFnData, TError, TData, TQueryKey>;
	children: (
		data: NonNullable<TData>,
	) => React.ReactElement | Array<React.ReactElement> | null;
	wrapper?: (children: React.ReactElement) => React.ReactElement;
	errorWrapper?: (children: React.ReactElement) => React.ReactElement;
	pending?: React.ReactElement | null;
	skeleton?: { className?: string; count?: number };
	empty?: (type: EmptyType) => React.ReactElement | null;
	error?: (error: TError) => React.ReactElement | null;
};

function Notice({
	title,
	description,
	error,
}: {
	title: string;
	description: string;
	error?: boolean;
}) {
	const Icon = error ? CircleAlertIcon : SearchXIcon;

	return (
		<Empty>
			<EmptyHeader>
				<EmptyMedia variant="icon">
					<Icon />
				</EmptyMedia>
				<EmptyTitle>{title}</EmptyTitle>
				<EmptyDescription>{description}</EmptyDescription>
			</EmptyHeader>
		</Empty>
	);
}

function getEmptyType(data: unknown): EmptyType | null {
	if (data === undefined || data === null) return "undefined";
	if (Array.isArray(data) && data.length === 0) return "array-empty";
	return null;
}

function LoadQueryInner<
	TQueryFnData = unknown,
	TData = unknown,
	TError = DefaultError,
	TQueryKey extends QueryKey = readonly unknown[],
>({
	label,
	api,
	children,
	errorWrapper = (c) => c,
	pending = <Loader />,
	skeleton,
	empty,
	error,
}: LoadQueryProps<TQueryFnData, TData, TError, TQueryKey>) {
	const {
		isPending,
		isEnabled,
		isError,
		error: queryError,
		data,
	} = useQuery(api);

	if (!isEnabled) return null;

	if (isPending && skeleton) {
		return errorWrapper(
			<>
				{Array.from({ length: skeleton.count ?? 1 }, (_, i) => (
					<Skeleton
						key={i as number}
						className={cn("bg-background", skeleton.className)}
					/>
				))}
			</>,
		);
	}

	if (isPending) return pending ? errorWrapper(pending) : null;

	if (isError) {
		if (error) {
			const el = error(queryError);
			return el ? errorWrapper(el) : null;
		}
		return errorWrapper(
			<Notice
				error
				title={`Could not load ${label}`}
				description={`The requested ${label} could not be loaded.`}
			/>,
		);
	}

	const emptyType = getEmptyType(data);

	if (emptyType) {
		if (empty) {
			const el = empty(emptyType);
			return el ? errorWrapper(el) : null;
		}
		const description =
			emptyType === "array-empty"
				? `No ${label} records were found.`
				: `The requested ${label} does not exist.`;
		return errorWrapper(
			<Notice title={`${label} not found`} description={description} />,
		);
	}

	return children(data as NonNullable<TData>);
}

/** Neo copy of `@/hooks/load` for the student area. */
export function LoadQuery<
	TQueryFnData = unknown,
	TData = unknown,
	TError = DefaultError,
	TQueryKey extends QueryKey = readonly unknown[],
>(props: LoadQueryProps<TQueryFnData, TData, TError, TQueryKey>) {
	const {
		label,
		api,
		wrapper = (c) => c,
		errorWrapper = (c) => c,
		error,
	} = props;

	if (!api) {
		const invalidQueryError = {
			message: `No valid ${label} identifier was found.`,
		} as TError;

		if (error) {
			const el = error(invalidQueryError);
			return el ? wrapper(errorWrapper(el)) : null;
		}

		return wrapper(
			errorWrapper(
				<Notice
					error
					title={`Invalid ${label}`}
					description={`No valid ${label} identifier was found.`}
				/>,
			),
		);
	}

	return wrapper(<LoadQueryInner {...props} wrapper={wrapper} />);
}
