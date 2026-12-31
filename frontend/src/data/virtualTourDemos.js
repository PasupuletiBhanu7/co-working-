const CC_BY_20 = {
  label: 'CC BY 2.0',
  url: 'https://creativecommons.org/licenses/by/2.0/',
};

const CC_BY_SA_40 = {
  label: 'CC BY-SA 4.0',
  url: 'https://creativecommons.org/licenses/by-sa/4.0/',
};

const CC_BY_40 = {
  label: 'CC BY 4.0',
  url: 'https://creativecommons.org/licenses/by/4.0/',
};

const demoArea = (id, name, panorama, title, creator, source, license) => ({
  id,
  name,
  panorama,
  projection: 'equirectangular',
  isDemo: true,
  attribution: {
    title,
    creator,
    source,
    license: license.label,
    licenseUrl: license.url,
  },
});

export const DEFAULT_VIRTUAL_TOURS = {
  'Co-Working': [
    demoArea(
      'demo-workspace',
      'Open Workspace',
      '/virtual-tour-demos/coworking/open-workspace.jpg',
      'Gemini South Office 360 Panorama',
      'NOIRLab/NSF/AURA/P. Horálek',
      'https://commons.wikimedia.org/wiki/File:Gemini_South_Office_360_Panorama_(2022_04_07_Pano360_GeminiS_Office-CC).jpg',
      CC_BY_40,
    ),
    demoArea(
      'demo-cabins',
      'Private Cabins',
      '/virtual-tour-demos/coworking/private-office.jpg',
      'Hilo Base Facility Director Office 360 Panorama',
      'International Gemini Observatory/NOIRLab/NSF/AURA/P. Horálek',
      'https://commons.wikimedia.org/wiki/File:Hilo_Base_Facility_Director_Office_360_Panorama_(2022_03_29_Hilo_360_Director_Office-CC).jpg',
      CC_BY_40,
    ),
    demoArea(
      'demo-meeting-rooms',
      'Meeting Room',
      '/virtual-tour-demos/coworking/meeting-room.jpg',
      'NOIRLab HQ Conference Room 360 Panorama',
      'NOIRLab/NSF/AURA/T. Slovinský',
      'https://commons.wikimedia.org/wiki/File:NOIRLab_HQ_Conference_Room_360_Panorama_(2022_03_22_360Pano_Conference_room_1-CC).jpg',
      CC_BY_40,
    ),
    demoArea(
      'demo-team-room',
      'Team Meeting Room',
      '/virtual-tour-demos/coworking/lounge.jpg',
      'The Crux Room at ESO Headquarters',
      'ESO/P. Horálek',
      'https://commons.wikimedia.org/wiki/File:The_Crux_room_at_ESO_HQ_(2017_11_01_ABC_Building_Crux_360-CC).jpg',
      CC_BY_40,
    ),
    demoArea(
      'demo-lounge',
      'Lounge',
      '/virtual-tour-demos/coworking/mansion-fountaingrove.jpg',
      'Mansion in Fountaingrove, California',
      'Bob Dass',
      'https://www.flickr.com/photos/54144402@N03/10010162843',
      CC_BY_20,
    ),
  ],
  'Function Hall': [
    demoArea(
      'demo-main-hall',
      'Grand Banquet Hall',
      '/virtual-tour-demos/banquet/banquet-hall-west.jpg',
      'Old Town Hall Banqueting Hall, West View',
      'Joachim Köhler',
      'https://commons.wikimedia.org/wiki/File:Leipzig-Altes-Rathaus-1OG-Festsaal-Westseite-IMG_6888-8x5B-360x180G-PanoS-04-03-2025.jpg',
      CC_BY_SA_40,
    ),
    demoArea(
      'demo-celebration-hall',
      'Celebration Hall',
      '/virtual-tour-demos/banquet/banquet-hall-south.jpg',
      'Old Town Hall Banqueting Hall, South View',
      'Joachim Köhler',
      'https://commons.wikimedia.org/wiki/File:Leipzig-Altes-Rathaus-1OG-Festsaal-S%C3%BCdseite-IMG_6818-8x5B-360x180G-PanoS-04-03-2025.jpg',
      CC_BY_SA_40,
    ),
    demoArea(
      'demo-reception-room',
      'Reception Foyer',
      '/virtual-tour-demos/banquet/banquet-foyer.jpg',
      'Old Town Hall Reception Room',
      'Joachim Köhler',
      'https://commons.wikimedia.org/wiki/File:Leipzig-Altes-Rathaus-1OG-zw-Festsaal-und-Ratsstube-IMG_6628-8x5B-360x180G-PanoS-04-03-2025.jpg',
      CC_BY_SA_40,
    ),
  ],
};
