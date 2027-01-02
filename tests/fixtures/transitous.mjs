// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich

// Factual excerpts of recorded Transitous responses from elija-7580/publit, Tests/Fixtures.
// geocode_berlin_oranienstrasse_25.json (a3f6c76), geocode.json and plan.json (a27b9b6).
// Only the fields used here, no live queries. Plan is the second Krems → Vienna itinerary.
// The address and stop searches are separate recordings, unrelated to the travel times.

export const addresses = [
  {type: "ADDRESS",name: "Oranienstraße 25",id: "",lat: 52.5010277,lon: 13.4207437,street: "Oranienstraße",houseNumber: "25",country: "DE",tz: "Europe/Berlin",areas: [{name: "Deutschland",adminLevel: 2,default: false}, {name: "Berlin",adminLevel: 4,default: true}]},
];

export const stops = [
  {type: "STOP",name: "Wien Stephansplatz",id: "at-PTA-Eastern-Region-Flex-2026_Pat:49:1320",lat: 48.20808593000001,lon: 16.371607410000003,country: "AT",tz: "Europe/Vienna",areas: [{name: "Austria",adminLevel: 2,default: false}, {name: "Vienna",adminLevel: 4,default: true}]},
  {type: "PLACE",name: "Stephansplatz",id: "way/[305627]",lat: 48.2082787,lon: 16.3716293,country: "AT",tz: "Europe/Vienna",areas: [{name: "Austria",adminLevel: 2,default: false}, {name: "Vienna",adminLevel: 4,default: true}]},
  {type: "PLACE",name: "City Stephansplatz",id: "node/[11543539902]",lat: 48.2085771,lon: 16.3740752,country: "AT",tz: "Europe/Vienna",areas: [{name: "Austria",adminLevel: 2,default: false}, {name: "Vienna",adminLevel: 4,default: true}]},
];

export const night = {
  duration: 5400,transfers: 1,startTime: "2026-10-06T20:49:00Z",endTime: "2026-10-06T22:19:00Z",
  legs: [
    {
      mode: "WALK",duration: 180,distance: 170,
      startTime: "2026-10-06T20:49:00Z",scheduledStartTime: "2026-10-06T20:49:00Z",endTime: "2026-10-06T20:52:00Z",scheduledEndTime: "2026-10-06T20:52:00Z",realTime: false,
      from: {name: "START",lat: 48.4095,lon: 15.6053,tz: "Europe/Vienna"},
      to: {name: "Krems Bahnhof",lat: 48.40875200000001,lon: 15.60468,tz: "Europe/Vienna",scheduledTrack: "2",track: "2"},
    },
    {
      mode: "REGIONAL_RAIL",routeShortName: "REX 2875",agencyName: "OEBB Personenverkehr AG Kundenservice",headsign: "Wien Franz-Josefs-Bahnhof",duration: 3660,
      startTime: "2026-10-06T20:52:00Z",scheduledStartTime: "2026-10-06T20:52:00Z",endTime: "2026-10-06T21:53:00Z",scheduledEndTime: "2026-10-06T21:53:00Z",realTime: false,cancelled: false,
      from: {name: "Krems Bahnhof",lat: 48.40875200000001,lon: 15.60468,tz: "Europe/Vienna",scheduledTrack: "2",track: "2"},
      to: {name: "Wien Heiligenstadt",lat: 48.249030000000005,lon: 16.365516999999997,tz: "Europe/Vienna",scheduledTrack: "2",track: "2"},
    },
    {
      mode: "WALK",duration: 120,distance: 78,
      startTime: "2026-10-06T21:53:00Z",scheduledStartTime: "2026-10-06T21:53:00Z",endTime: "2026-10-06T21:55:00Z",scheduledEndTime: "2026-10-06T21:55:00Z",realTime: false,
      from: {name: "Wien Heiligenstadt",lat: 48.249030000000005,lon: 16.365516999999997,tz: "Europe/Vienna",scheduledTrack: "2",track: "2"},
      to: {name: "Wien Heiligenstadt",lat: 48.248659120000006,lon: 16.365849209999997,tz: "Europe/Vienna",scheduledTrack: "2",track: "2"},
    },
    {
      mode: "SUBWAY",routeShortName: "U4",agencyName: "Wiener Linien GmbH & Co KG",headsign: "Wien Hütteldorf",duration: 480,
      startTime: "2026-10-06T22:00:00Z",scheduledStartTime: "2026-10-06T22:00:00Z",endTime: "2026-10-06T22:08:00Z",scheduledEndTime: "2026-10-06T22:08:00Z",realTime: false,cancelled: false,
      from: {name: "Wien Heiligenstadt",lat: 48.248659120000006,lon: 16.365849209999997,tz: "Europe/Vienna",scheduledTrack: "2",track: "2"},
      to: {name: "Wien Schwedenplatz",lat: 48.21177954,lon: 16.37812019,tz: "Europe/Vienna",scheduledTrack: "2",track: "2"},
    },
    {
      mode: "WALK",duration: 660,distance: 767,
      startTime: "2026-10-06T22:08:00Z",scheduledStartTime: "2026-10-06T22:08:00Z",endTime: "2026-10-06T22:19:00Z",scheduledEndTime: "2026-10-06T22:19:00Z",realTime: false,
      from: {name: "Wien Schwedenplatz",lat: 48.21177954,lon: 16.37812019,tz: "Europe/Vienna",scheduledTrack: "2",track: "2"},
      to: {name: "END",lat: 48.2085,lon: 16.3721,tz: "Europe/Vienna"},
    },
  ],
};
