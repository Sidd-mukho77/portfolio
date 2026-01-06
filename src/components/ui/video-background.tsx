import React, { memo } from 'react';

const VideoBackground = memo(() => {
    return (
        <div className="fixed inset-0 w-full h-full z-0 pointer-events-none">
            <video
                autoPlay
                loop
                muted
                playsInline
                className="absolute top-0 left-0 w-full h-full object-cover opacity-100"
            >
                <source src="/assets/background.mp4" type="video/mp4" />
                Your browser does not support the video tag.
            </video>
            {/* Slight overlay for contrast */}
            <div className="absolute inset-0 bg-black/10" />
        </div>
    );
});

export default VideoBackground;
