
import React from 'react';
import { FaStar } from 'react-icons/fa';
import StoryPhoto from "./StoryPhoto";
import { useSuccessStories } from '../Utils/Utils';

import { Link } from 'react-router';
import Loader from './Loader2';

const SuccessStoryBlog = () => {
    const { data: successStories = [], isLoading: loading, isError } = useSuccessStories();

    if (loading) return <Loader />;

    const sortedStories = [...successStories].sort(
        (a, b) => new Date(b.marriageDate) - new Date(a.marriageDate)
    );

    return (
        <section className=" max-w-screen-xl  mx-auto min-h-screen   py-32 px-4 ">
            <div className="">
                <div className="text-center mb-12">
                    <h4 className="text-[#A67C2E] text-sm font-bold uppercase tracking-wide mb-2">Success Stories</h4>
                    <h2 className="text-4xl font-extrabold text-ink subtitle-font font-serif">Malayalee Journeys, Beautiful Beginnings</h2>
                    <p className="text-gray-500 mt-3 max-w-xl mx-auto">
                        Discover inspiring stories of connection, understanding and new beginnings from the Kairali Match Makers community.
                    </p>
                    <img src="/flower.png" alt="flower" className="w-40 mx-auto mt-4" />
                </div>

                {sortedStories.length === 0 && (
                    <p className={`text-center ${isError ? 'text-red-500' : 'text-gray-500'}`}>
                        {isError
                            ? 'We could not load the stories. Please try again later.'
                            : 'No success stories have been shared yet.'}
                    </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10">
                    {sortedStories.map((story) => (
                        <div
                            key={story._id}
                            className="bg-white rounded-2xl shadow hover:shadow-lg overflow-hidden transition-all duration-300"
                        >
                            <StoryPhoto story={story} className="w-full h-64" />
                            <div className="p-6">
                                <div className="flex items-center justify-between mb-2">
                                    <p className="text-sm text-gold-dark font-medium">
                                        {new Date(story.marriageDate).toDateString()}
                                    </p>
                                    <div className="flex items-center">
                                        {Array.from({ length: story.rating }).map((_, i) => (
                                            <FaStar key={i} className="text-gold text-sm" />
                                        ))}
                                    </div>
                                </div>
                                <h3 className="text-xl font-bold text-ink mb-2">{story.title}</h3>
                                <p className="text-gray-600 text-sm leading-relaxed line-clamp-4 mb-4">
                                    {story.story}
                                </p>
            
                                <Link
                                    to={`/success-story/${story._id}`}
                                    className="inline-block bg-[#2B211C] text-white text-sm px-5 py-2 rounded hover:bg-[#5C1620] transition"
                                >
                                    Read Full Story
                                </Link>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default SuccessStoryBlog;
