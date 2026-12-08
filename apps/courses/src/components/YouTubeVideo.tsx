import React, { useState } from 'react';
import { AspectRatio, Box, Flex, Text } from '@chakra-ui/react';
import { faPlay } from '@fortawesome/free-solid-svg-icons';

import Icon from './Icon';

// Click-to-load YouTube player. Nothing is requested from YouTube or Google
// until the visitor presses play, so no third-party cookies or requests happen
// on page load. After the click it loads the privacy-enhanced
// youtube-nocookie.com player and starts playing, so it still takes one click.
export default ({ video, title = 'OpenMined Courses', ...props }: any) => {
  const [playing, setPlaying] = useState(false);

  return (
    <AspectRatio width="100%" ratio={16 / 9} {...props}>
      {playing ? (
        <Box
          as="iframe"
          title={title}
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(
            video
          )}?autoplay=1&modestbranding=1&rel=0`}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      ) : (
        <Box
          as="button"
          type="button"
          aria-label={`Play video: ${title}`}
          onClick={() => setPlaying(true)}
          bg="gray.900"
          color="white"
          borderRadius="md"
          cursor="pointer"
          _hover={{ bg: 'gray.800' }}
          _focus={{ outline: 'none', boxShadow: 'outline' }}
        >
          <Flex direction="column" align="center" justify="center" h="100%">
            <Flex
              align="center"
              justify="center"
              boxSize={16}
              borderRadius="full"
              bg="whiteAlpha.300"
              mb={4}
            >
              <Icon icon={faPlay} boxSize={6} ml={1} />
            </Flex>
            <Text fontWeight="bold">Play video</Text>
            <Text fontSize="sm" color="gray.300" mt={1}>
              Loads from YouTube when you press play
            </Text>
          </Flex>
        </Box>
      )}
    </AspectRatio>
  );
};
