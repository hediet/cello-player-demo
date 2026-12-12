\version "2.24.3"
\language "english"

% Solo part, p. 4 only. Simrock, Berlin, 1896, plate 10540.
% The explicit string numbers are read by the hand model: \1 = A, \2 = D.
% Numbered \finger marks are from the part; the other digits are suggestions.
#(set-global-staff-size 16.5)
\header {
  title = \markup \fontsize #-1 "Cello Concerto in B minor, Op. 104"
  subtitle = \markup \normal-text \small "I. Allegro   ·   Solo violoncello   ·   mm. 223–255"
  composer = "Antonín Dvořák"
  tagline = ##f
}
\paper {
  paper-width = 297\mm
  paper-height = 210\mm
  left-margin = 11\mm
  right-margin = 10\mm
  top-margin = 8\mm
  bottom-margin = 9\mm
  indent = 0
  page-count = #1
  ragged-right = ##t
  ragged-last-bottom = ##f
  system-system-spacing = #'((basic-distance . 17) (minimum-distance . 12)
                             (padding . 2) (stretchability . 8))
}

solo = {
  \override Fingering.direction = #UP
  \omit StringNumber
  \override Score.RehearsalMark.self-alignment-X = #CENTER
  \set Score.rehearsalMarkFormatter = #format-mark-box-numbers
  \barNumberCheck #223
  r2 r4 \oneVoice \once \omit Staff.CueEndClef \cueClefUnset \clef tenor
  \once \override TextScript.self-alignment-X = #RIGHT
  ef'4-2\1\pp^\markup \italic "Solo · A" |
  \barNumberCheck #224
  \mark #10
  \tempo \markup \italic "in tempo" 4 = 100
  af'2.-1\1(_\markup \italic "molto espress. e sostenuto" bf'8-2\1 cf''8-3\1) |
  \barNumberCheck #225
  af'2.-1\1( af'4-1\1--) |
  \barNumberCheck #226
  af'2.-3\1( gf'8-1\1 ef'8-3\2)^\markup \italic "D" |
  \barNumberCheck #227
  af'2.-1\1^\markup \italic "A" ( af'4-1\1--) |
  \barNumberCheck #228
  gs'2-1\1\< as'4-2\1( b'!4-3\1) |
  \barNumberCheck #229
  b'2-3\1\f as'4-2\1( gs'4-1\1) |
  \barNumberCheck #230
  gss'4-\finger "1"\1( as'4-2\1) b'4.-\finger "3"\1( as'8-\finger "3"\1) |
  \break
  \barNumberCheck #231
  as'4-3\1\>( fss'4-\finger "1"\1)
  \acciaccatura { \once \override Fingering.font-size = #-2 fs'!8-\finger "4"\1 } e'4.-\finger "2"\1\!( ds'8-\finger "1"\1) |
  \barNumberCheck #232
  ds'2.-1\1\mp( e'8-2\1 fs'8-4\1) |
  \barNumberCheck #233
  ds'2.-1\1( ds'4-1\1--) |
  \barNumberCheck #234
  ds'2-4\1(\< cs'4.-2\1 b8-1\1\!) |
  \barNumberCheck #235
  cs'2.-2\1\> cs'4-2\1\!( |
  \barNumberCheck #236
  ds'2-4\1\pp b4-1\1 gs4-4\2)^\markup \italic "D" |
  \barNumberCheck #237
  b2.-3\2(\> as4-2\2\!) |
  \barNumberCheck #238
  gs1-1\2( |
  \barNumberCheck #239
  b2-3\2 ds'2-\finger "2"\2) |
  \break
  \newSpacingSection
  \revert Score.SpacingSpanner.spacing-increment
  \override Score.SpacingSpanner.base-shortest-duration = #(ly:make-moment 1/16)
  \override Fingering.staff-padding = #5.4
  \barNumberCheck #240
  css'16-1\2\upbow\p_\markup { \italic "dolce e animato" \hspace #1 \small "D–D–A–D" } ( ds'16-2\2) b'16-3\1( ds'16-2\2)
  css'16-1\2( ds'16-2\2) b'16-3\1( ds'16-2\2)
  css'16-1\2( ds'16-2\2) b'16-3\1( ds'16-2\2)
  css'16-1\2( ds'16-2\2) b'16-3\1( ds'16-2\2) |
  \barNumberCheck #241
  ds'16-1\2( e'16-2\2) cs''16-3\1( e'16-2\2)
  ds'16-1\2( e'16-2\2) cs''16-3\1( e'16-2\2)
  ds'16-1\2( e'16-2\2) cs''16-3\1( e'16-2\2)
  ds'16-1\2( e'16-2\2) cs''16-3\1( e'16-2\2) |
  \barNumberCheck #242
  css'16-1\2( ds'16-2\2) b'16-3\1( ds'16-2\2)
  css'16-1\2( ds'16-2\2) b'16-3\1( ds'16-2\2)
  css'16-1\2( ds'16-2\2) b'16-3\1( ds'16-2\2)
  css'16-1\2( ds'16-2\2) b'16-3\1( ds'16-2\2) |
  \barNumberCheck #243
  bs16-1\2(_\markup \italic "dim." cs'!16-2\2) as'16-3\1( cs'16-2\2)
  bs16-1\2( cs'16-2\2) as'16-3\1( cs'16-2\2)
  bs16-1\2( cs'16-2\2) as'16-3\1( cs'16-2\2)
  bs16-1\2( cs'16-2\2) as'16-3\1( cs'16-2\2) |
  \break
  \barNumberCheck #244
  as16-1\2\pp( b!16-2\2) gs'16-3\1( b16-2\2)
  as16-1\2( b16-2\2) gs'16-3\1( b16-2\2)
  as16-1\2( b16-2\2) gs'16-3\1( b16-2\2)
  as16-1\2( b16-2\2) gs'16-3\1( b16-2\2) |
  \barNumberCheck #245
  gss16-1\2( as16-2\2) fss'16-3\1( as16-2\2)
  gss16-1\2( as16-2\2) fss'16-3\1( as16-2\2)
  gss16-1\2( as16-2\2) fss'16-3\1( as16-2\2)
  gss16-1\2( as16-2\2) fss'16-3\1( as16-2\2) |
  \barNumberCheck #246
  as16-1\2( b16-2\2) gs'16-3\1( b16-2\2)
  as16-1\2( b16-2\2) gs'16-3\1( css'16-\finger "1"\2)
  css'16-1\2( ds'16-2\2) b'16-3\1--( ds'16-2\2)
  css'16-1\2( ds'16-2\2) b'16-3\1( ds'16-2\2) |
  \barNumberCheck #247
  css'16-1\2^\markup \italic "sul D" (\< ds'16-2\2) ds'16-\finger "1"\2( fs'!16-3\2)
  fs'16-3\2( e'16-2\2) e'16-2\2( ds'16-1\2\!)
  ds'16-1\2( fs'16-3\2\>) fs'16-3\2( e'16-2\2)
  e'16-\finger "3"\2( ds'16-2\2) css'16-1\2( ds'16-2\2\!) |
  \break
  \barNumberCheck #248
  \mark #11
  css'16-1\2\p_\markup \small "D–D–A–D" ( ds'16-2\2) b'16-3\1( ds'16-2\2)
  css'16-1\2( ds'16-2\2) b'16-3\1( ds'16-2\2)
  css'16-1\2( ds'16-2\2) b'16-3\1( ds'16-2\2)
  css'16-1\2( ds'16-2\2) b'16-3\1( ds'16-2\2) |
  \barNumberCheck #249
  ds'16-1\2( e'16-2\2) cs''16-3\1( e'16-2\2)
  ds'16-1\2( e'16-2\2) cs''16-3\1( e'16-2\2)
  ds'16-1\2( e'16-2\2) cs''16-3\1( e'16-2\2)
  ds'16-1\2( e'16-2\2) cs''16-3\1( e'16-2\2) |
  \clef treble
  \override Fingering.staff-padding = #3.7
  \barNumberCheck #250
  es'16-1\2( fs'16-2\2) d''!16-3\1( fs'16-2\2)
  es'16-1\2( fs'16-2\2) d''16-3\1( fs'16-2\2)
  es'16-1\2( fs'16-2\2) d''16-3\1( fs'16-2\2)
  es'16-1\2( fs'16-2\2) d''16-3\1( fs'16-2\2) |
  \barNumberCheck #251
  fs'16-1\2(_\markup \italic "poco a poco cresc." g'!16-2\2) e''16-3\1( g'16-2\2)
  fs'16-1\2( g'16-2\2) e''16-3\1( g'16-2\2)
  fs'16-1\2( g'16-2\2) e''16-3\1( g'16-2\2)
  fs'16-1\2( g'16-2\2) e''16-3\1( g'16-2\2) |
  \break
  \barNumberCheck #252
  gs'16-1\2(\< a'16-2\2) fs''16-3\1( a'16-2\2)
  gs'16-1\2( a'16-2\2) fs''16-3\1( a'16-2\2)
  gs'16-1\2( a'16-2\2) fs''16-3\1( a'16-2\2)
  gs'16-1\2( a'16-2\2) fs''16-3\1( a'16-2\2\!) |
  \barNumberCheck #253
  a'16-1\2( bf'16-2\2) g''16-3\1( bf'16-2\2)
  a'16-1\2( bf'16-2\2) g''16-3\1( bf'16-2\2)
  a'16-1\2( bf'16-2\2) g''16-3\1( bf'16-2\2)
  a'16-1\2( bf'16-2\2) g''16-3\1( bf'16-2\2) |
  \barNumberCheck #254
  gs'16-1\2( a'16-2\2) fs''16-3\1( a'16-2\2)
  gs'16-1\2( a'16-2\2) fs''16-3\1( a'16-2\2)
  gs'16-1\2(_\markup \italic "cresc." a'16-2\2) fs''16-3\1( a'16-2\2)
  gs'16-1\2( a'16-2\2) fs''16-3\1( a'16-2\2\!) |
  \barNumberCheck #255
  a'16-1\2( bf'16-2\2) g''16-3\1( bf'16-2\2)
  a'16-1\2(\< bf'16-2\2) g''16-3\1( bf'16-2\2)
  a'16-1\2( bf'16-2\2) g''16-3\1( bf'16-2\2)
  a'16-1\2( bf'16-2\2) g''16-3\1( bf'16-2\2\!) |
  \barNumberCheck #256
}

\score {
  \new Staff <<
    \new Voice {
      \clef bass \key b \minor \time 4/4
      \set Score.currentBarNumber = #222
      \override Score.SpacingSpanner.spacing-increment = #2.1
      \voiceOne r1^\markup \bold "14" |
      \solo
    }
    \new CueVoice {
      \voiceTwo \cueClef "treble" \stemUp
      ef'4(_\markup \italic "molto ritard." ff' ef' ff') |
      ef'1
    }
  >>
  \layout {
    \context { \Score \override BarNumber.font-size = #-3 }
    \context {
      \Voice
      \override Fingering.font-size = #-2
      \override Fingering.padding = #0.5
      \override Fingering.staff-padding = #0.95
    }
  }
}
\score {
  \new Staff \with { midiInstrument = "cello" } {
    \set Score.currentBarNumber = #223
    \key b \minor \time 4/4
    \tempo 4 = 100
    \solo
  }
  \midi { }
}
