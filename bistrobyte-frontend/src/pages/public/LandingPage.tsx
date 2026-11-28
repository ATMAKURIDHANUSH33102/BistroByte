import {
  ArrowRight,
  BadgeCheck,
  Bike,
  ChefHat,
  ClipboardCheck,
  MapPinned,
  Search,
  ShieldCheck,
  ShoppingBag,
  Timer,
  ToggleRight,
  UtensilsCrossed,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { menuApi } from '../../api/menuApi'
import { DishImage, SafeImage } from '../../components/ui/Brand'
import { ButtonLink } from '../../components/ui/Button'
import { ErrorState, Skeleton } from '../../components/ui/Feedback'
import { useAuth } from '../../context/AuthContext'
import { ROLE_HOME } from '../../utils/redirect'
import { useApiQuery } from '../../hooks/useApiQuery'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { CATEGORY_LABELS, formatCurrency } from '../../utils/format'
import { photoUrl, type PhotoKey } from '../../utils/foodImages'

const CHANNELS: Array<{ title: string; icon: typeof Bike; photo: PhotoKey; body: string; detail: string }> = [
  {
    title: 'Dine-in',
    icon: UtensilsCrossed,
    photo: 'fineDining',
    body: 'Seated with us? Order from your phone and tell us your table — the kitchen sends it straight over.',
    detail: 'Needs a table number',
  },
  {
    title: 'Takeaway',
    icon: ShoppingBag,
    photo: 'burger',
    body: 'Order ahead, follow the kitchen’s progress, and collect from the counter when it’s ready for pickup.',
    detail: 'Collect at the counter',
  },
  {
    title: 'Delivery',
    icon: Bike,
    photo: 'overheadSpread',
    body: 'Add your address at checkout. You’ll see when your order leaves the kitchen and when it arrives.',
    detail: 'Needs a delivery address',
  },
]

const STEPS = [
  { icon: Search, title: 'Browse', body: 'Explore a menu served live from our kitchen, with sold-out dishes clearly marked.' },
  { icon: ShoppingBag, title: 'Order', body: 'Choose dine-in, takeaway or delivery. Prices are confirmed by the restaurant when you order.' },
  { icon: ChefHat, title: 'Prepare', body: 'Kitchen staff confirm your order and move it through preparation stage by stage.' },
  { icon: MapPinned, title: 'Track', body: 'Follow each stage from your order page — refresh any time to see the latest status.' },
]

export default function LandingPage() {
  useDocumentTitle('')
  const { user } = useAuth()

  return (
    <>
      <Hero signedInHome={user ? ROLE_HOME[user.role] : null} />
      <ChannelsSection />
      <MenuPreview />
      <OperationsSection />
      <HowItWorks />
      <ExperienceSection />
      <ClosingCta signedIn={user !== null} />
    </>
  )
}

function Hero({ signedInHome }: { signedInHome: string | null }) {
  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto grid grid-cols-1 max-w-7xl items-center gap-12 px-4 pt-10 pb-16 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:px-8 lg:pt-16 lg:pb-24">
        <div className="animate-rise">
          <p className="eyebrow">Dine-in · Takeaway · Delivery</p>
          <h1 className="mt-4 font-display text-[2.6rem] leading-[1.05] font-semibold tracking-tight text-balance text-ink-900 sm:text-6xl lg:text-[4.25rem]">
            Restaurant favourites, <em className="font-medium text-ember-600 not-italic">ordered your way.</em>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-600">
            BistroByte brings our whole menu to your screen. Pick how you want to eat, place your order, and follow it from the
            kitchen pass to your table, the counter or your door.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink to="/menu" size="lg" icon={<UtensilsCrossed className="size-5" aria-hidden="true" />}>
              Explore the menu
            </ButtonLink>
            {signedInHome ? (
              <ButtonLink to={signedInHome} size="lg" variant="secondary">
                Go to my account
              </ButtonLink>
            ) : (
              <ButtonLink to="/login" size="lg" variant="secondary">
                Sign in
              </ButtonLink>
            )}
          </div>
          <ul className="mt-10 grid grid-cols-1 max-w-xl gap-4 text-sm sm:grid-cols-3">
            {[
              { icon: ToggleRight, text: 'Live availability from the kitchen' },
              { icon: ShieldCheck, text: 'Totals confirmed by the restaurant' },
              { icon: Timer, text: 'Stage-by-stage order tracking' },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-2.5 text-ink-700">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ember-50 text-ember-600">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="pt-1.5 leading-snug font-semibold">{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative animate-rise [animation-delay:120ms]">
          <div className="absolute -inset-6 -z-10 rounded-[3rem] bg-linear-to-br from-ember-100 via-cream-200 to-transparent opacity-80" aria-hidden="true" />
          <div className="relative aspect-[4/5] overflow-hidden rounded-[2.5rem] shadow-lift sm:aspect-[5/4] lg:aspect-[4/5]">
            <SafeImage
              src={photoUrl('tableSpread', 1200)}
              alt="A table spread with several plated dishes"
              loading="eager"
              className="size-full"
              fallbackLabel="BistroByte"
            />
            <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-ink-950/80 to-transparent p-6 pt-24">
              <div className="flex flex-wrap gap-2">
                {['Dine-in', 'Takeaway', 'Delivery'].map((label) => (
                  <span key={label} className="rounded-full bg-cream-50/95 px-3 py-1.5 text-xs font-bold text-ink-900">
                    {label}
                  </span>
                ))}
              </div>
              <p className="mt-3 max-w-xs font-display text-xl leading-snug font-semibold text-cream-50">
                One kitchen, one menu, every way you like to eat.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function ChannelsSection() {
  return (
    <section aria-labelledby="channels-title" className="border-y border-cream-300/70 bg-cream-50">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="eyebrow">Three ways to order</p>
          <h2 id="channels-title" className="mt-3 font-display text-4xl font-semibold tracking-tight text-balance text-ink-900 sm:text-5xl">
            However you're eating today, we've set a place for you.
          </h2>
        </div>
        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {CHANNELS.map(({ title, icon: Icon, photo, body, detail }) => (
            <article key={title} className="group overflow-hidden rounded-3xl border border-cream-300/80 bg-cream-100 shadow-card">
              <div className="aspect-[16/10] overflow-hidden">
                <SafeImage src={photoUrl(photo, 800, 500)} alt="" className="size-full transition duration-700 group-hover:scale-105" />
              </div>
              <div className="p-6">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-ink-900 text-cream-50">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="font-display text-2xl font-semibold text-ink-900">{title}</h3>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-ink-600">{body}</p>
                <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-ember-700">
                  <BadgeCheck className="size-4" aria-hidden="true" />
                  {detail}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

function MenuPreview() {
  const menu = useApiQuery((signal) => menuApi.list({ available: true }, signal), [])
  const items = menu.data?.slice(0, 6) ?? []

  return (
    <section aria-labelledby="menu-preview-title" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <p className="eyebrow">On the menu now</p>
          <h2 id="menu-preview-title" className="mt-3 font-display text-4xl font-semibold tracking-tight text-ink-900 sm:text-5xl">
            Straight from today's kitchen
          </h2>
          <p className="mt-3 text-ink-500">These dishes are loaded live from the BistroByte menu service.</p>
        </div>
        <ButtonLink to="/menu" variant="dark" icon={<ArrowRight className="size-4" aria-hidden="true" />} className="flex-row-reverse">
          Full menu
        </ButtonLink>
      </div>

      <div className="mt-10">
        {menu.loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-28 rounded-3xl" />
            ))}
          </div>
        ) : menu.error ? (
          <ErrorState error={menu.error} onRetry={menu.reload} compact title="The menu couldn't be loaded" />
        ) : items.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-cream-300 p-10 text-center text-ink-500">
            No dishes are available right now. Please check back soon.
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <li key={item.id}>
                <Link
                  to="/menu"
                  className="group flex items-center gap-4 rounded-3xl border border-cream-300/80 bg-cream-50 p-3 shadow-card transition hover:-translate-y-0.5 hover:shadow-lift"
                >
                  <DishImage name={item.name} category={item.category} width={240} height={240} className="size-24 shrink-0 rounded-2xl" />
                  <div className="min-w-0 flex-1 pr-2">
                    <p className="text-xs font-bold text-ember-700">{CATEGORY_LABELS[item.category]}</p>
                    <p className="mt-0.5 truncate font-display text-lg font-semibold text-ink-900">{item.name}</p>
                    <p className="mt-1 text-sm font-bold text-ink-700 tabular-nums">{formatCurrency(item.price)}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

function OperationsSection() {
  return (
    <section aria-labelledby="ops-title" className="bg-ink-900 text-cream-50">
      <div className="mx-auto grid grid-cols-1 max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div className="relative order-last aspect-[4/3] overflow-hidden rounded-[2rem] lg:order-first">
          <SafeImage src={photoUrl('chefFlame', 1100)} alt="A chef cooking over an open flame in a busy kitchen" className="size-full" />
        </div>
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-ember-400 uppercase">Honest availability · Clear tracking</p>
          <h2 id="ops-title" className="mt-3 font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Sold out means sold out. On the way means on the way.
          </h2>
          <div className="mt-10 space-y-8">
            <div className="flex gap-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-ink-700 text-ember-400">
                <ToggleRight className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-lg font-bold">Menu availability set by the kitchen</h3>
                <p className="mt-1.5 leading-relaxed text-ink-300">
                  When a dish runs out, staff mark it unavailable and it can't be added to a cart. Every item is checked again against
                  the live menu when you place your order.
                </p>
              </div>
            </div>
            <div className="flex gap-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-ink-700 text-ember-400">
                <ClipboardCheck className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-lg font-bold">Stage-by-stage order tracking</h3>
                <p className="mt-1.5 leading-relaxed text-ink-300">
                  Placed, confirmed, preparing, ready or out for delivery, then delivered — each stage is set by kitchen staff, with an
                  estimated time where the restaurant provides one. Your tracking page refreshes periodically while it's open.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-title" className="scroll-mt-20">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">How it works</p>
          <h2 id="how-title" className="mt-3 font-display text-4xl font-semibold tracking-tight text-ink-900 sm:text-5xl">
            Browse, order, prepare, track
          </h2>
        </div>
        <ol className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ icon: Icon, title, body }, index) => (
            <li key={title} className="relative rounded-3xl border border-cream-300/80 bg-cream-50 p-6 shadow-card">
              <div className="flex items-center justify-between">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-ember-600 text-white">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="font-display text-5xl font-semibold text-cream-300" aria-hidden="true">
                  0{index + 1}
                </span>
              </div>
              <h3 className="mt-6 font-display text-2xl font-semibold text-ink-900">
                <span className="sr-only">Step {index + 1}: </span>
                {title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-600">{body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function ExperienceSection() {
  return (
    <section aria-labelledby="experience-title" className="border-t border-cream-300/70 bg-cream-50">
      <div className="mx-auto grid grid-cols-1 max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div>
          <p className="eyebrow">Your account</p>
          <h2 id="experience-title" className="mt-3 font-display text-4xl font-semibold tracking-tight text-balance text-ink-900 sm:text-5xl">
            Everything about your order, in one calm place
          </h2>
          <ul className="mt-8 space-y-4">
            {[
              'A cart that re-checks prices and availability before you check out',
              'Channel-aware checkout: a table number for dine-in, an address for delivery',
              'The final total and order number confirmed by the restaurant, not estimated',
              'Your full order history, with details and tracking for each order',
              'Cancel an order yourself while it is still waiting for the kitchen',
            ].map((text) => (
              <li key={text} className="flex gap-3 text-ink-700">
                <BadgeCheck className="mt-0.5 size-5 shrink-0 text-ember-600" aria-hidden="true" />
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="aspect-[5/4] overflow-hidden rounded-[2rem] shadow-lift">
          <SafeImage src={photoUrl('guestDining', 1100)} alt="Guests enjoying a meal together at a restaurant table" className="size-full" />
        </div>
      </div>
    </section>
  )
}

function ClosingCta({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="px-4 py-20 sm:px-6 lg:px-8">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2.5rem] bg-ember-600 px-6 py-16 text-center text-white sm:px-12">
        <div className="absolute -top-24 -right-24 size-72 rounded-full bg-ember-500/60" aria-hidden="true" />
        <div className="absolute -bottom-28 -left-16 size-72 rounded-full bg-ember-700/50" aria-hidden="true" />
        <div className="relative">
          <h2 className="font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">Hungry already?</h2>
          <p className="mx-auto mt-3 max-w-lg text-ember-50">The menu is open. Your table, your counter or your door — you choose.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <ButtonLink to="/menu" size="lg" variant="dark">
              Explore the menu
            </ButtonLink>
            {!signedIn && (
              <ButtonLink to="/register" size="lg" variant="secondary">
                Create an account
              </ButtonLink>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
