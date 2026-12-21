import React, { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import axiosInstance from '../../Axios Instance/axios';
import BiodataCard from './BiodataCard';
import BiodataFilters from './BiodataFilters';
import Loader from '../../Components/Loader';
import { EMPTY_FILTERS, filtersFromParams, filtersToParams } from '../../Utils/biodataFilters';

const ITEMS_PER_PAGE = 12;

// The URL is the single source of truth for the criteria and the page number,
// so the homepage search, the back button, refresh and shared links all work.
const BiodatasPage = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const filters = useMemo(() => filtersFromParams(searchParams), [searchParams]);
    const criteria = filtersToParams(filters).toString();
    const requestedPage = Math.max(parseInt(searchParams.get('page')) || 1, 1);

    const { data, isLoading, isError, isFetching, isPlaceholderData, refetch } = useQuery({
        queryKey: ['biodatas', criteria, requestedPage],
        queryFn: async () => {
            const params = { ...Object.fromEntries(new URLSearchParams(criteria)), page: requestedPage, limit: ITEMS_PER_PAGE };
            const res = await axiosInstance.get('/biodatas', { params });
            return res.data;
        },
        placeholderData: keepPreviousData,
    });

    const { data: locations = [] } = useQuery({
        queryKey: ['biodataLocations'],
        queryFn: async () => (await axiosInstance.get('/biodatas/locations')).data,
        staleTime: 5 * 60 * 1000,
    });

    const { biodatas = [], total = 0, page: currentPage = 1, totalPages = 1 } = data || {};

    const applyFilters = (next) => setSearchParams(filtersToParams(next));
    const resetFilters = () => setSearchParams(filtersToParams(EMPTY_FILTERS));

    const goToPage = (page) => {
        const params = filtersToParams(filters);
        if (page > 1) params.set('page', String(page));
        setSearchParams(params);
        window.scrollTo({ top: 0 });
    };

    return (
        <div className="max-w-screen-xl min-h-screen mx-auto py-42  px-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Re-keyed so the form shows the criteria of the current URL */}
                <BiodataFilters
                    key={criteria}
                    initialFilters={filters}
                    locations={locations}
                    onApply={applyFilters}
                    onReset={resetFilters}
                />

                {/* Biodata Listing */}
                <div className="md:col-span-2 space-y-4">
                    <h1 className=' border-b-2 pb-4 border-gold uppercase text-xl font-semibold'>find your malayalee match
                        {data && <span className='text-maroon text-2xl subtitle-font'> {total}</span>}</h1>
                    {isLoading ? (
                        <Loader></Loader>
                    ) : isError ? (
                        <div role="alert" className="text-center text-red-500 text-xl">
                            We could not load the profiles.
                            <p className="text-gray-500 text-sm mt-2">Please check your connection and try again.</p>
                            <button
                                type="button"
                                onClick={() => refetch()}
                                disabled={isFetching}
                                className="mt-4 bg-maroon text-white text-base px-5 py-2 rounded hover:bg-maroon-dark disabled:opacity-60"
                            >
                                {isFetching ? 'Retrying…' : 'Try Again'}
                            </button>
                        </div>
                    ) : biodatas.length === 0 ? (
                        <div className="text-center text-red-500 text-xl">
                            No matrimonial profiles found.
                            <p className="text-gray-500 text-sm mt-2">
                                Try adjusting your search preferences to discover more matches.
                            </p>
                            {criteria && (
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    className="mt-4 bg-maroon text-white text-base px-5 py-2 rounded hover:bg-maroon-dark"
                                >
                                    Show All Profiles
                                </button>
                            )}
                        </div>
                    ) : (
                        <div
                            aria-busy={isPlaceholderData}
                            className={`grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 transition-opacity ${isPlaceholderData ? 'opacity-50' : ''}`}
                        >
                            {biodatas.map(bio => (
                                <BiodataCard key={bio._id} data={bio} />
                            ))}
                        </div>
                    )}

                    {/* Pagination Controls */}
                    {!isError && totalPages > 1 && (
                        <nav aria-label="Pagination" className="flex flex-wrap justify-center gap-3 mt-20">
                            <button
                                onClick={() => goToPage(currentPage - 1)}
                                disabled={currentPage === 1}
                                className={`px-3 py-1 rounded border ${currentPage === 1 ? 'cursor-not-allowed opacity-50' : 'hover:bg-gray-200'}`}
                            >
                                Previous
                            </button>
                            {[...Array(totalPages).keys()].map(num => (
                                <button
                                    key={num}
                                    onClick={() => goToPage(num + 1)}
                                    aria-current={currentPage === num + 1 ? 'page' : undefined}
                                    className={`px-3 py-1 rounded border ${currentPage === num + 1 ? 'bg-maroon text-white' : 'hover:bg-gray-200'}`}
                                >
                                    {num + 1}
                                </button>
                            ))}
                            <button
                                onClick={() => goToPage(currentPage + 1)}
                                disabled={currentPage === totalPages}
                                className={`px-3 py-1 rounded border ${currentPage === totalPages ? 'cursor-not-allowed opacity-50' : 'hover:bg-gray-200'}`}
                            >
                                Next
                            </button>
                        </nav>
                    )}
                </div>
            </div>
        </div>
    );
};

export default BiodatasPage;
