import React, { useState } from 'react';
import { Building2, Camera, Compass } from 'lucide-react';
import { FACILITIES } from '../data/campusData';

interface CampusShowcaseProps {
  onMatchAtriumView: () => void;
}

export const CampusShowcase: React.FC<CampusShowcaseProps> = ({
  onMatchAtriumView,
}) => {
  const [imgError, setImgError] = useState(false);

  return (
    <section id="campus-life" className="space-y-10">
      {/* Real Campus Reference Photo + 3D Architectural Comparison */}
      <div className="rounded-xl bg-white border border-slate-200 overflow-hidden shadow-sm">
        <div className="grid lg:grid-cols-[1.25fr_1fr] items-stretch">
          <div className="relative min-h-[280px] bg-slate-100">
            {!imgError ? (
              <img
                src="/assets/aistudio/image_abd2b3a9.png"
                alt="Inside the central multi-story open-air courtyard atrium at Bangalore Institute of Technology"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full lg:h-full object-cover"
              />
            ) : (
              <div className="flex h-full min-h-[280px] flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-slate-100 to-slate-200">
                <Building2 className="w-10 h-10 text-slate-400 mb-2" />
                <p className="text-sm font-medium text-slate-700">
                  BIT Central Atrium Courtyard
                </p>
              </div>
            )}
          </div>

          <div className="p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Architectural Reference · Central Atrium
              </p>
              <h2
                className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900"
                style={{ textWrap: 'balance' }}
              >
                Modeled after BIT’s eight-story courtyard building
              </h2>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                Every wing in the 3D navigator mirrors the open-air quadrangle at
                K.R. Road—from the pastel sage-green corridor parapets and brushed
                stainless-steel railings to the blue-grey elevator core with mustard-yellow
                structural pillars, granite-inlaid marble walkways, and potted palms.
              </p>

              <div className="mt-5 pt-5 border-t border-slate-200 grid grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="text-slate-500">Levels Mapped</div>
                  <div className="mt-0.5 text-base font-bold text-slate-900 font-mono-tabular">
                    G + 7 Floors
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Campus Destinations</div>
                  <div className="mt-0.5 text-base font-bold text-slate-900 font-mono-tabular">
                    24 Locations
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onMatchAtriumView}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                Match Photo Angle in 3D
              </button>
              <a
                href="#explorer"
                onClick={(e) => {
                  e.preventDefault();
                  onMatchAtriumView();
                }}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 hover:text-[#1D4ED8] transition-colors whitespace-nowrap"
              >
                <Compass className="w-4 h-4" />
                Explore courtyard
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Other Campus Facilities */}
      <div className="rounded-xl bg-white border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Other campus facilities
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Listed consistently across public college pages. Exact floors and locations aren’t
              mapped yet.
            </p>
          </div>
          <span className="text-xs font-mono-tabular text-slate-500">
            6 campus amenities
          </span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FACILITIES.map((fac) => (
            <article
              key={fac.id}
              className="rounded-lg border border-slate-200 bg-slate-50/60 p-4 flex flex-col justify-between"
            >
              <div>
                <p className="text-xs text-slate-500">{fac.tag}</p>
                <h3 className="mt-1 text-base font-semibold text-slate-900">
                  {fac.title}
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  {fac.description}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
