const CC_BY_20 = {
  label: 'CC BY 2.0',
  url: 'https://creativecommons.org/licenses/by/2.0/',
};

const CC_BY_SA_30 = {
  label: 'CC BY-SA 3.0',
  url: 'https://creativecommons.org/licenses/by-sa/3.0/',
};

const demoArea = (id, name, panorama, title, creator, source, license = CC_BY_20) => ({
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
      'demo-reception',
      'Reception',
      '/virtual-tour-demos/coworking/mansion-fountaingrove.jpg',
      'Mansion in Fountaingrove, California',
      'Bob Dass',
      'https://www.flickr.com/photos/54144402@N03/10010162843',
    ),
    demoArea(
      'demo-workspace',
      'Open Workspace',
      '/virtual-tour-demos/coworking/chambers-of-curiosities.jpg',
      'The Chambers of Curiosities',
      'heiwa4126',
      'https://www.flickr.com/photos/57552634@N00/4230981620',
    ),
    demoArea(
      'demo-cabins',
      'Private Cabins',
      '/virtual-tour-demos/coworking/mansion-fountaingrove.jpg',
      'Mansion in Fountaingrove, California',
      'Bob Dass',
      'https://www.flickr.com/photos/54144402@N03/10010162843',
    ),
    demoArea(
      'demo-meeting-rooms',
      'Meeting Rooms',
      '/virtual-tour-demos/coworking/chambers-of-curiosities.jpg',
      'The Chambers of Curiosities',
      'heiwa4126',
      'https://www.flickr.com/photos/57552634@N00/4230981620',
    ),
    demoArea(
      'demo-lounge',
      'Lounge',
      '/virtual-tour-demos/coworking/planet-sio-site.jpg',
      'Planet SIO-SITE',
      'heiwa4126',
      'https://www.flickr.com/photos/57552634@N00/3458601119',
    ),
  ],
  'Function Hall': [
    demoArea(
      'demo-main-hall',
      'Main Hall',
      '/virtual-tour-demos/banquet/museum-of-snow-and-ice.jpg',
      'Museum of Snow and Ice 1',
      'vitroid',
      'https://www.flickr.com/photos/77581941@N00/5209623258',
    ),
    demoArea(
      'demo-wedding-stage',
      'Wedding Stage',
      '/virtual-tour-demos/coworking/mansion-fountaingrove.jpg',
      'Mansion in Fountaingrove, California',
      'Bob Dass',
      'https://www.flickr.com/photos/54144402@N03/10010162843',
    ),
    demoArea(
      'demo-dining-area',
      'Dining Area',
      '/virtual-tour-demos/coworking/chambers-of-curiosities.jpg',
      'The Chambers of Curiosities',
      'heiwa4126',
      'https://www.flickr.com/photos/57552634@N00/4230981620',
    ),
    demoArea(
      'demo-entrance',
      'Entrance',
      '/virtual-tour-demos/banquet/peninsula-tokyo.jpg',
      'In the back of the Peninsula Tokyo',
      'heiwa4126',
      'https://www.flickr.com/photos/57552634@N00/2209461984',
    ),
    demoArea(
      'demo-outdoor-lawn',
      'Outdoor Lawn',
      '/virtual-tour-demos/banquet/jordan-pond.jpg',
      'Jordan Pond',
      'Matthew Petroff',
      'https://github.com/mpetroff/pannellum/tree/master/examples',
      CC_BY_SA_30,
    ),
  ],
};
