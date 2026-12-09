import React, { useState } from 'react';
import { AspectRatio, Box, Flex, Image, Text } from '@chakra-ui/react';
import { faPlay } from '@fortawesome/free-solid-svg-icons';

import Icon from './Icon';
import { videoThumbnailUrl } from '../helpers/video';

// Click-to-load YouTube player. Nothing is requested from YouTube or Google
// until the visitor presses play, so no third-party cookies or requests happen
// on page load. The thumbnail behind the play button is served from our own
// domain (a static file, or the videoThumbnail function), not from YouTube.
// After the click it loads the privacy-enhanced youtube-nocookie.com player and
// starts playing, so it still takes one click.
export default ({
  video,
  thumbnail,
  title = 'OpenMined Courses',
  ...props
}: any) => {
  const [playing, setPlaying] = useState(false);
  const [thumbnailFailed, setThumbnailFailed] = useState(false);
  const thumbnailSrc = thumbnail || videoThumbnailUrl(video);
  const showThumbnail = !!thumbnailSrc && !thumbnailFailed;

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
          overflow="hidden"
          cursor="pointer"
          // No `position` here: AspectRatio makes its child position:absolute
          // (at the lowest style priority), and that already holds the
          // thumbnail. Setting it would drop the button below the ratio spacer.
          role="group"
          _focus={{ outline: 'none', boxShadow: 'outline' }}
        >
          {showThumbnail && (
            <Image
              src={thumbnailSrc}
              alt=""
              loading="lazy"
              onError={() => setThumbnailFailed(true)}
              position="absolute"
              top={0}
              left={0}
              width="100%"
              height="100%"
              objectFit="cover"
            />
          )}
          <Flex
            direction="column"
            align="center"
            justify="center"
            h="100%"
            w="100%"
            position="relative"
            bg={showThumbnail ? 'blackAlpha.400' : 'transparent'}
            _groupHover={{ bg: showThumbnail ? 'blackAlpha.300' : 'gray.800' }}
            transition="background 0.2s"
          >
            <Flex
              align="center"
              justify="center"
              boxSize={16}
              borderRadius="full"
              bg={showThumbnail ? 'blackAlpha.700' : 'whiteAlpha.300'}
              mb={4}
            >
              <Icon icon={faPlay} boxSize={6} ml={1} />
            </Flex>
            <Text fontWeight="bold" textShadow="0 1px 3px rgba(0,0,0,0.6)">
              Play video
            </Text>
            <Text
              fontSize="sm"
              color="gray.100"
              mt={1}
              textShadow="0 1px 3px rgba(0,0,0,0.6)"
            >
              Loads from YouTube when you press play
            </Text>
          </Flex>
        </Box>
      )}
    </AspectRatio>
  );
};
