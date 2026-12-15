import { Link } from 'react-router-dom';
import { FiMapPin, FiArrowRight, FiCalendar } from 'react-icons/fi';
import { assetUrl } from '../../utils/config';
import { cn, tag } from '../../utils/ui';

/** Kartu event. `compact` = versi beranda (lebar tetap untuk geser horizontal). */
export default function EventCard({ activity, compact = false, onOpen }) {
  const body = (
    <>
      <div className="relative aspect-[16/10] overflow-hidden bg-sky-soft">
        {activity.image ? (
          <img src={assetUrl(activity.image)} alt={activity.title} loading="lazy" className="size-full object-cover transition duration-300 group-hover:scale-[1.03]" />
        ) : (
          <span className="grid size-full place-items-center bg-sky-soft text-4xl text-sky">
            <FiCalendar />
          </span>
        )}
        {activity.badge && <span className={cn(tag, 'absolute top-3 left-3')}>{activity.badge}</span>}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <h3 className="text-base leading-snug font-semibold lg:text-[17px]">{activity.title}</h3>
        {activity.location && (
          <span className="flex items-center gap-1.5 text-[13px] font-medium text-link">
            <FiMapPin aria-hidden className="shrink-0" /> {activity.location}
          </span>
        )}
        <p className={cn('text-sm leading-relaxed text-muted', compact ? 'line-clamp-2' : 'line-clamp-3')}>{activity.description}</p>
        {!compact && (
          <span className="mt-auto inline-flex items-center gap-1 pt-2 text-sm font-semibold text-navy">
            Selengkapnya <FiArrowRight />
          </span>
        )}
      </div>
    </>
  );
  const cls = cn(
    'group flex flex-col overflow-hidden rounded-2xl border border-line bg-white p-0 text-left text-navy transition hover:border-sky-2 hover:shadow-soft',
    compact && 'w-[78vw] max-w-[320px] lg:w-[360px] lg:max-w-none',
  );
  if (compact) {
    return (
      <Link to="/kegiatan" className={cls}>
        {body}
      </Link>
    );
  }
  return (
    <button type="button" className={cls} onClick={() => onOpen(activity)}>
      {body}
    </button>
  );
}
