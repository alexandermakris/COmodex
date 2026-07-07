# Feature Registry

The master checklist for the exhaustive per-feature quality pass. Every
feature in the game gets a row. A row is **done** only when all 8 rubric
points pass: functional, logic/depth, visual (tokens), states & motion,
responsive (375px+), accessibility, copy & voice, edge cases.

Resumable: a fresh session picks up at the first `todo`. Update the row
when you start (`in-progress`) and when you finish (`done` + note).

Status key: `todo` · `in-progress` · `done` · `blocked(<reason>)`

---

## 0. Infrastructure (this pass's own tooling)

| Feature | Files | Status | Notes |
|---|---|---|---|
| Preview harness (`?preview=`) | src/App.jsx, src/dev/PreviewHarness.jsx | done | Dev-only; renders any registered component with mock props |
| Feature registry | docs/FEATURE_REGISTRY.md | done | This file |

## 1. Onboarding & identity

| Feature | Files | Status | Notes |
|---|---|---|---|
| AuthScreen | src/components/auth/AuthScreen.jsx | done | Forgot-password flow + Exeter CTS identity (d8dc4ba); recovery deep-link screen is a follow-up |
| PlayerProfileSetup | src/components/PlayerProfileSetup.jsx | todo | |
| CharacterCreation (builder UI) | src/components/quicklife/CharacterCreation.jsx | done | Garment picker w/ live mini-avatar swatches, 6 one-tap Looks, Surprise-me randomizer, conditional fabric/tie/shirt sections, mobile overflow fixed (b8a3b89) |
| CharacterAvatar (SVG render) | src/components/shared/CharacterAvatar.jsx | done | 10 garments + 12 colours + 3 fabric patterns, 6 new hairstyles, 2 new skin tones, eye/glasses polish; FIXED document-global SVG id collision that made all same-size avatars share one suit colour (9566642) |
| Player profile page | src/components/TraderProfilePage.jsx (verify name) | todo | |

## 2. Shell

| Feature | Files | Status | Notes |
|---|---|---|---|
| MainMenu | src/components/MainMenu.jsx | todo | Three-door layout post-Tycoon-cut; Exeter CTS identity missing |
| TopBar + career nav | src/components/TopBar.jsx, src/data/careerNav.js | todo | Tools dropdown 25 items; Simple/Deep toggle shipped, needs commit |
| BottomNav (mobile) | src/components/BottomNav.jsx | todo | |
| Routing / view switch | src/App.jsx | todo | Stale-view null-render trap; legacy route comments |
| LoadingScreen | src/components/LoadingScreen.jsx | todo | |
| Auth loading shell timeout | src/state/authContext.jsx | done | 5s race, degrades to sign-in + console.warn (d8dc4ba) |
| PWA banner / update flow | src/components/PWAUpdateBanner.jsx | todo | |
| Daily streak / daily view | src/App.jsx `daily` view + its component | todo | |
| Mail view | src/App.jsx `mail` view | todo | |
| Wrapped view | src/components/ComodexWrapped.jsx | todo | |
| Recap view | src/App.jsx `recap` view | todo | |
| Society view | src/engine/societyPage.js + component | todo | |
| Hall of Fame | src/components/HallOfFamePage.jsx | todo | Reads commodex_retired_careers_v1 |

## 3. Career — core loop

| Feature | Files | Status | Notes |
|---|---|---|---|
| CareerHub (slots) | src/components/CareerHub.jsx | todo | |
| RunSetup (archetype/modifiers) | src/components/RunSetup.jsx | done | Only wired modifiers shown, LIVE EFFECT tags, fake ability cards removed (fff15c4) |
| Roguelite engine wiring | src/engine/roguelite.js, src/state/store.jsx | done | Iron Stomach + Tight Book wired (0a8742f); Sixth Sense/Deep Dive engine helpers ready, UI hook deferred |
| Onboarding cinematic | src/components/Onboarding.jsx | done | Desk voice, reduced-motion guard, 44px, firm reference fixed (fff15c4) |
| DailyLoop composer | src/components/DailyLoop.jsx (2,005 lines) | todo | 100+ imports; density; phase structure is sound |
| — Brief phase + extractSignal | src/engine/brief.js, BriefBreakdown, BriefSignalCard | todo | Strongest pedagogy — promote, don't bury |
| — Situation cards | src/data/situationCards.js + card component | todo | |
| — Event phase | src/engine/events.js, CareerEventCard | todo | |
| — Trading phase | trading components inside DailyLoop | todo | |
| — EOD summary | EODSummary inside DailyLoop | todo | skip-3-days undermines day weight |
| Daily missions | src/engine/missions.js | done | 17 mission ids auto-detect on trade/day actions (0a8742f); narrative missions stay manual |
| WhileYouWereAway | src/components/WhileYouWereAway.jsx | todo | |

## 4. Career — sub-routes (Game switch)

| Feature | Files | Status | Notes |
|---|---|---|---|
| MarketsPage | src/components/MarketsPage.jsx | done | Mobile segmented control + scrollable chips + select groups (ee71fb9); verified at 375px |
| IntelDashboard | src/components/IntelDashboard.jsx | done | Tokens/mobile/44px presentation pass (d92f03c) |
| StatsPage | src/components/StatsPage.jsx | done | Hero + 3 KPI tiles + 9 collapsed accordions; tokens sweep (6453af3); browser-verified |
| Journal | src/components/Journal.jsx | done | Desk-note narrative from trade data, key migration, 44px delete (61bee44); browser-verified |
| ObjectivesPage | src/components/ObjectivesPage.jsx | done | Playfair header, tokens, laconic copy (61bee44) |
| ApplyPage | src/components/ApplyPage.jsx | todo | |
| TradeArchive | src/components/TradeArchive.jsx | todo | |
| GlossaryPanel | src/components/GlossaryPanel.jsx | done | Header, 44px search/tabs, voice (61bee44) |
| CareerGuide | src/components/CareerGuide.jsx | todo | |
| SkillsPanel | src/components/SkillsPanel.jsx | todo | unlocks.js promises `skills` — verify real payoff |
| PsychologyPanel | src/components/PsychologyPanel.jsx | todo | Genuine pedagogy — surface weekly |
| HistoricalScenarioScreen | src/components/HistoricalScenarioScreen.jsx | done | Playable via buildCompetitionCareer + CompetitionDesk in nested StoreProvider (465c8bd); browser-verified |
| MDWeeklyConversation | src/components/MDWeeklyConversation.jsx | done | House tokens; Hartwell voice, 10+ entries/tone (d92f03c) |
| WeeklyFocus | src/components/WeeklyFocus.jsx | todo | Weekly* family overlap |
| CommodityMastery | src/components/CommodityMastery.jsx | todo | |
| CorrelationMatrix | src/components/CorrelationMatrix.jsx | todo | |
| PortfolioHeatMap | src/components/PortfolioHeatMap.jsx | todo | |
| AnnualTradingLetter | src/components/AnnualTradingLetter.jsx | todo | |
| AchievementPanel | src/components/AchievementPanel.jsx (+AchievementsPanel dupe?) | todo | Two similarly-named files — resolve |
| ClassroomMode | src/components/ClassroomMode.jsx | todo | |
| PortfolioTimeline | src/components/PortfolioTimeline.jsx | todo | |
| BenchmarkTracker | src/components/BenchmarkTracker.jsx | todo | |
| MentorLetter | src/components/MentorLetter.jsx | todo | |
| CityMap | src/components/CityMap.jsx | todo | |
| WorldMap | src/components/WorldMap.jsx | todo | |
| CommodTimes (newspaper) | src/components/CommodTimes.jsx, src/engine/commodTimes.js | done | Headline bank ~doubled, orphaned shocks covered, mobile broadsheet (4f8dd4a) |
| WeeklyReportsArchive | src/components/WeeklyReportsArchive.jsx | todo | |

## 5. Career — ceremonies & endings

| Feature | Files | Status | Notes |
|---|---|---|---|
| PromotionCeremony | src/components/PromotionCeremony.jsx | done | Tokens + laconic MD quotes (ef39317) |
| BankruptcyScreen | src/components/BankruptcyScreen.jsx | done | 3 paths verified vs reducer; copy/state mismatches fixed (ef39317) |
| RetirementScreen | src/components/RetirementScreen.jsx | done | Letter cites best/worst ticket, city arc, junior legacy from state (ef39317) |
| RunSummary | src/components/RunSummary.jsx | done | Tokens + de-emoji; share-card intact (ef39317) |
| Promotion system coherence | src/engine/ranks.js vs src/engine/cohortPromotion.js | todo | AMBER: dual system contradiction; tooltips lie |
| Path-to-next-rank visibility | CohortPromotionStatus.jsx | todo | Player needs a fuel gauge |

## 6. Leagues (src/modes/online/)

| Feature | Files | Status | Notes |
|---|---|---|---|
| LeaguesLanding | LeaguesLanding.jsx | todo | Mixes leagues + sponsored; empty-state copy |
| CreateLeague | CreateLeague.jsx | todo | Duration presets 4w/8w/12w/academic-year (BACKLOG 3) |
| Host Start-Season + roster lock | leagueApi.js, supabase migration | todo | BACKLOG 3 — locked decision #4; RPC guard |
| JoinLeague | JoinLeague.jsx | todo | Preview-before-commit is good; post-start rejection |
| LeagueLeaderboard | LeagueLeaderboard.jsx | todo | initialCash hardcoded 50k bug |
| LeagueGameView | LeagueGameView.jsx | todo | Client-side season end; final_rank unused |
| LeagueChat | LeagueChat.jsx | todo | localStorage → league_messages table |
| LeagueDraft | LeagueDraft.jsx | todo | localStorage → league_drafts |
| LeagueMidSeasonTrade | LeagueMidSeasonTrade.jsx | todo | localStorage → league_trade_proposals |
| SharedPortfolioInvite | SharedPortfolioInvite.jsx | todo | localStorage → shared_portfolios |
| ExeterCupView | ExeterCupView.jsx | todo | cup_brackets table unused |
| LeagueCaptainPick | LeagueCaptainPick.jsx | todo | config.twists.captain vs config.captain schema drift |
| LeagueTransferWindow | LeagueTransferWindow.jsx | todo | |
| LeagueWeeklyAwards | LeagueWeeklyAwards.jsx | todo | |
| LeagueMiniCup | LeagueMiniCup.jsx | todo | |
| LeagueEndScreen + legacy | LeagueEndScreen.jsx, engine/leagueLegacy.js | todo | Archive write path vs Supabase flow |
| TopSocietiesView | TopSocietiesView.jsx | todo | |
| DailyContestCard | DailyContestCard.jsx, engine/dailyContest.js | todo | |
| Folder rename online→leagues | whole folder | todo | BACKLOG 2 — do LAST in this area to avoid conflicting diffs |

## 7. Competitions (src/modes/competitions/)

| Feature | Files | Status | Notes |
|---|---|---|---|
| Mode reachability (top-level door) | App.jsx, MainMenu.jsx | todo | AMBER product call: 3rd door vs Featured tab (BACKLOG 7 recommends door) |
| Scenario list surface | scenarios/index.js + new listing UI | todo | 9 scenarios orphaned — surface them |
| CompetitionDesk | CompetitionDesk.jsx (1,032 lines) | todo | |
| Competition leaderboard | competitionState.js:258-312 | todo | |
| Lifetime meta + badges | competitionMeta.js | todo | Key/shape mismatch with traderTier.js |
| Sponsored cards + one-tap join | ../online/SponsoredCompetitions.jsx | todo | Join routes through CreateLeague — needs fresh-$50k onramp |
| Sponsor scorecard artefact | new | blocked(RED: needs operator decision on PDF pipeline hosting) | BACKLOG 6 — flag design proposal in OPEN_QUESTIONS |
| 9 scenarios content pass | scenarios/*.js | todo | |

## 8. Engine systems (depth verification)

| Feature | Files | Status | Notes |
|---|---|---|---|
| Market sim core | prices.js, variables.js, commodities.js, prng.js | todo | Strongest layer — verify only |
| Events system | events.js | todo | |
| Stale shock engines | commodityArcs, economicSurprises, geopoliticalEvents, weatherEvents | todo | Dead variable names — fix or delete (BACKLOG 20) |
| expertTake.js | engine/expertTake.js | todo | Reads nonexistent state.marketVariables — fix or delete |
| Achievements | achievements.js | todo | Duplicate IDs; Quick Climb unreachable |
| Unlocks | unlocks.js | todo | Trader tier reward poverty (BACKLOG 17) |
| Trader tier | traderTier.js | todo | Reads wrong keys — permanently 0 |
| Rivals | rivals.js, deskBanter.js | todo | 3 rivals; Webb hardcoded |
| Storylines | storylines.js | todo | Verify integration — may be dead |
| Meta progression | metaProgression.js | todo | Dead rank tiers director/md |
| Dead engine code sweep | leagues.js, competitionSeed.js | todo | Zero importers — delete (BACKLOG 8) |
| localStorage key registry | new src/state/storageKeys.js | todo | BACKLOG 19 — 135 raw calls, chaotic prefixes |
| persist() debounce | src/state/store.jsx:4424 | todo | BACKLOG 19 |

## 9. Cross-cutting

| Feature | Files | Status | Notes |
|---|---|---|---|
| Design-system unification | tokens.js everywhere; kill raw hex | todo | Sweep per-screen as each feature is done; final grep gate |
| prefers-reduced-motion | global | todo | No guards anywhere; OfficeView-style infinite pulses |
| Touch targets ≥44px | global | todo | Journal ×, TopBar tabs, chips |
| AA contrast | text.ghost on surface.deep fails | todo | Adjust ghost usage or shade |
| Mobile pass (375px) | per-feature | todo | Verify with each feature |
| Sound | src/utils (sfx) | todo | |
| Exeter CTS identity in copy | AuthScreen, MainMenu, Leagues | todo | BACKLOG 15 |
| Tycoon deletion | modes/tycoon/, firmEngine.js, foundedFirm refs | todo | BACKLOG 12 — archive pattern |

---

*Created 2026-07-05 by the completion pass. Update rows as you work.*
