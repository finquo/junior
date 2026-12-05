"use client";

import {
	type DefaultError,
	type QueryKey,
	type UseQueryOptions,
	useQuery,
} from "@tanstack/react-query";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "design/ui/empty";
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
	children: (data: NonNullable<TData>) => React.ReactElement | null;
	wrapper?: (children: React.ReactElement) => React.ReactElement;
	pending?: React.ReactElement;
	empty?: (type: EmptyType) => React.ReactElement;
	error?: (error: TError) => React.ReactElement;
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
	pending = <Loader />,
	empty,
	error,
}: LoadQueryProps<TQueryFnData, TData, TError, TQueryKey>) {
	const { isPending, isError, error: queryError, data } = useQuery(api);

	if (isPending) return pending;

	if (isError) {
		if (error) return error(queryError);
		return (
			<Notice
				error
				title={`Could not load ${label}`}
				description={`The requested ${label} could not be loaded.`}
			/>
		);
	}

	const emptyType = getEmptyType(data);

	if (emptyType) {
		if (empty) return empty(emptyType);
		const description =
			emptyType === "array-empty"
				? `No ${label} records were found.`
				: `The requested ${label} does not exist.`;
		return <Notice title={`${label} not found`} description={description} />;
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
	const { label, api, wrapper = (c) => c, error } = props;

	if (!api) {
		const invalidQueryError = {
			message: `No valid ${label} identifier was found.`,
		} as TError;

		if (error) return wrapper(error(invalidQueryError));

		return wrapper(
			<Notice
				error
				title={`Invalid ${label}`}
				description={`No valid ${label} identifier was found.`}
			/>,
		);
	}

	return wrapper(<LoadQueryInner {...props} wrapper={wrapper} />);
}
