"use client";

import {
	type DefaultError,
	type QueryKey,
	type UseQueryOptions,
	useQuery,
} from "@tanstack/react-query";
import { CircleAlertIcon, SearchXIcon } from "lucide-react";
import type * as React from "react";
import Loader from "@/components/loader";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";

type EmptyType = "undefined" | "array-empty";

type LoadQueryProps<
	TQueryFnData = unknown,
	TData = unknown,
	TError = DefaultError,
	TQueryKey extends QueryKey = readonly unknown[],
> = {
	label: string;
	api: UseQueryOptions<TQueryFnData, TError, TData, TQueryKey>;
	children: (data: NonNullable<TData>) => React.ReactElement;
	wrapper?: (children: React.ReactElement) => React.ReactElement;
	errorWrapper?: (children: React.ReactElement) => React.ReactElement;
	pending?: React.ReactElement;
	empty?: (type: EmptyType) => React.ReactElement;
	error?: (error: TError) => React.ReactElement;
};

function DefaultEmpty({ label, type }: { label: string; type: EmptyType }) {
	return (
		<Empty>
			<EmptyHeader>
				<EmptyMedia variant="icon">
					<SearchXIcon />
				</EmptyMedia>
				<EmptyTitle>{label} Not Found</EmptyTitle>
				<EmptyDescription>
					{type === "array-empty"
						? `No ${label} records were found.`
						: `The requested ${label} does not exist.`}
				</EmptyDescription>
			</EmptyHeader>
		</Empty>
	);
}

function DefaultError({ label }: { label: string }) {
	return (
		<Empty>
			<EmptyHeader>
				<EmptyMedia
					variant="icon"
					className="bg-destructive/10 text-destructive"
				>
					<CircleAlertIcon />
				</EmptyMedia>
				<EmptyTitle>Error fetch "{label}"</EmptyTitle>
				<EmptyDescription>
					The requested {label} could not be loaded.
				</EmptyDescription>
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
	empty,
	error,
}: LoadQueryProps<TQueryFnData, TData, TError, TQueryKey>) {
	const { isPending, isError, error: queryError, data } = useQuery(api);

	if (isPending) return errorWrapper(pending);

	if (isError) {
		return errorWrapper(
			error ? error(queryError) : <DefaultError label={label} />,
		);
	}

	const emptyType = getEmptyType(data);

	if (emptyType) {
		return errorWrapper(
			empty ? (
				empty(emptyType)
			) : (
				<DefaultEmpty label={label} type={emptyType} />
			),
		);
	}

	return children(data as NonNullable<TData>);
}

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

		return wrapper(
			errorWrapper(
				error ? (
					error(invalidQueryError)
				) : (
					<Empty>
						<EmptyHeader>
							<EmptyMedia
								variant="icon"
								className="bg-destructive/10 text-destructive"
							>
								<CircleAlertIcon />
							</EmptyMedia>
							<EmptyTitle>Invalid {label}</EmptyTitle>
							<EmptyDescription>
								No valid {label} identifier was found.
							</EmptyDescription>
						</EmptyHeader>
					</Empty>
				),
			),
		);
	}

	return wrapper(<LoadQueryInner {...props} wrapper={wrapper} />);
}
