export const identity = {
  name: 'Antonio Rueda-Toicen',
  site: 'Digital Spacetime',
  github: 'https://github.com/andandandand',
  linkedin: 'https://www.linkedin.com/in/antonioruedatoicen/',
  scholar: 'https://scholar.google.com/citations?user=dHPJfnoAAAAJ',
};

export const hackathons = [
  {
    date: new Date('2026-10-18'),
    title: 'Nebius Build Week Hackathon',
    partners: 'Nebius & NVIDIA',
    source: 'Photos',
    link: 'https://www.picdrop.com/maxiwert/cUSocc2zUA',
  },
  {
    date: new Date('2025-08-01'),
    title: 'Food Waste Estimation Hackathon',
    partners: 'Voxel51 & HPI',
    source: 'Event page',
    link: 'https://voxel51.com/events/food-waste-estimation-hackathon-computer-vision-for-sustainability-1-august-2025',
  },
];

export function projectLinkLabel(shortTitle: string, title: string) {
  return shortTitle.includes(title) ? shortTitle : shortTitle + ' — ' + title;
}

export const projects = [
  {
    id: 'course',
    title: 'Practical Computer Vision MOOC',
    shortTitle: 'Practical Computer Vision MOOC',
    detail:
      'I created this hands-on PyTorch course for openHPI. Start with a convolutional network, then try object detection, segmentation and vision-language models in Python.',
    source: 'openHPI',
    type: 'Online Course',
    url: 'https://open.hpi.de/learn/computervision2025?locale=en',
    action: 'Open course',
    other: 'Computer Vision Bootcamp repository',
    related: 'https://github.com/andandandand/practical-computer-vision',
    playlist: 'https://youtube.com/playlist?list=PLf-F6yXx9sp9YgRLzuegQWxA71XD13tVH&si=BrlNOMEYuaNnuYIZ',
    color: 'red',
  },
  {
    id: 'berlin',
    title: 'Berlin Computer Vision Group',
    shortTitle: 'Berlin CV',
    detail:
      'I organize free workshops for people who want to work through computer vision problems in Python. Bring a laptop and join us, whatever your level of experience.',
    source: 'Meetup',
    type: 'Community',
    url: 'https://www.meetup.com/berlin-computer-vision-group/',
    action: 'Find a workshop',
    color: 'blue',
  },
  {
    id: 'jaguar',
    title: 'Jaguar Re-Identification',
    shortTitle: 'Jaguar Re-ID',
    detail:
      'Can a model tell two jaguars apart by their spots, or does it recognize the riverbank? I hosted a Kaggle competition using photographs from Brazil’s Pantanal.',
    source: 'Kaggle',
    type: 'Competition',
    url: 'https://jaguaridentification.github.io/',
    action: 'Visit project website',
    other: 'Read the paper',
    related: 'https://arxiv.org/abs/2604.09690',
    color: 'yellow',
  },
  {
    id: 'clip',
    title: 'Hyper3-CLIP',
    shortTitle: 'Hyper3-CLIP',
    detail:
      'Hyper3-CLIP is a vision-language model trained in hyperbolic space. It encodes semantic hierarchies and part-whole relationships, achieving SOTA on zero-shot classification.',
    source: 'GitHub',
    type: 'Research',
    url: 'https://github.com/Hyper3Labs/hyper3-clip',
    action: 'Explore the code',
    other: 'Read the paper',
    related: 'https://arxiv.org/abs/2608.29313',
    color: 'ink',
  },
];
