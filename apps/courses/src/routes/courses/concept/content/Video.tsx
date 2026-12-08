import React from 'react';
import { Flex } from '@chakra-ui/react';

import YouTubeVideo from '../../../../components/YouTubeVideo';

export default ({ video, spacing = 0 }: any) => (
  <Flex justify="center" my={spacing}>
    <YouTubeVideo video={video} />
  </Flex>
);
