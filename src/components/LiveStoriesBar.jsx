import { useEffect, useState } from 'react'
import { Radio, Sparkles } from 'lucide-react'
import { ISLAND_STORIES } from '../data/stories'
import { fetchWikiDetails } from '../services/wiki'

function StoryBubble({ story, isSeen, onOpen }) {
  const [fetchedThumb, setFetchedThumb] = useState(null)
  const hasPreloadedPhoto = Boolean(story.photos?.length)
  const thumbUrl = story.photos?.[0] || fetchedThumb

  useEffect(() => {
    if (hasPreloadedPhoto) return undefined
    let active = true
    fetchWikiDetails(story.wikiQuery, story.category).then((res) => {
      if (active && res?.imageUrl) {
        setFetchedThumb(res.imageUrl)
      }
    })
    return () => {
      active = false
    }
  }, [hasPreloadedPhoto, story.wikiQuery, story.category])

  return (
    <button
      type="button"
      onClick={() => onOpen(story)}
      className="group flex shrink-0 flex-col items-center gap-1.5 w-[72px] cursor-pointer"
    >
      <div
        className={`relative flex h-[64px] w-[64px] items-center justify-center rounded-full p-[3px] transition-transform duration-200 group-active:scale-95 ${
          isSeen
            ? 'bg-[#CBD8EC]'
            : `bg-linear-to-tr ${story.gradient} shadow-[0_6px_14px_-4px_rgba(0,112,243,0.32)]`
        }`}
      >
        <div className="h-full w-full rounded-full border-[2.5px] border-white overflow-hidden bg-[#E5F1FF] flex items-center justify-center">
          {thumbUrl ? (
            <img
              src={thumbUrl}
              alt={story.label}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className={`h-full w-full bg-linear-to-br ${story.gradient} opacity-80 flex items-center justify-center text-white`}>
              <Sparkles className="h-5 w-5" />
            </div>
          )}
        </div>

        {/* Badge AO VIVO / região */}
        {story.id === 'story-agora' ? (
          <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-0.5 rounded-full bg-[#F02D65] px-1.5 py-[1px] text-[8.5px] font-extrabold text-white ring-2 ring-white tracking-wide">
            <Radio className="h-2 w-2" />
            VIVO
          </span>
        ) : (
          <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 rounded-full bg-[#0B1F3A] px-1.5 py-[1px] text-[8px] font-bold text-white ring-2 ring-white whitespace-nowrap">
            {story.badge}
          </span>
        )}
      </div>

      <span className="text-[11px] font-semibold text-[#0B1F3A] leading-tight text-center truncate w-full">
        {story.label}
      </span>
    </button>
  )
}

export default function LiveStoriesBar({ seenStoryIds, onOpenStory }) {
  return (
    <div className="bg-white border-b border-[#DCE8F8]">
      <div className="flex items-center justify-between px-3.5 pt-2 pb-0.5">
        <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#0070F3]">
          Stories das Praias &amp; Ilha · 4+ fotos
        </span>
        <span className="text-[10px] font-semibold text-[#526B8D]">
          Deslize e toque
        </span>
      </div>
      <div
        className="flex items-start gap-3 overflow-x-auto no-scrollbar px-3.5 py-2.5"
        aria-label="Stories de atrações em tempo real"
      >
        {ISLAND_STORIES.map((story) => (
          <StoryBubble
            key={story.id}
            story={story}
            isSeen={seenStoryIds.has(story.id)}
            onOpen={onOpenStory}
          />
        ))}
      </div>
    </div>
  )
}
