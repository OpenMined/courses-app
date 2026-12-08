import React from 'react';
import { Box, Flex, Heading, Text, Button } from '@chakra-ui/react';

import GridContainer from '../../components/GridContainer';
import Icon from '../../components/Icon';

// The community map that used to sit beside this text loaded member locations
// from stats.openmined.org (no longer online) and a world map from
// raw.githubusercontent.com, so it never rendered. It has been removed rather
// than left making failing third-party requests on every home page visit.
export default ({ title, description, buttons }) => (
  <Box bg="gray.900" color="white" py={16}>
    <GridContainer>
      <Flex direction="column" align={['center', null, null, 'flex-start']}>
        <Box maxW="3xl">
          <Heading as="h2" size="2xl" mb={4}>
            {title}
          </Heading>
          <Text color="gray.400" fontSize="lg" mb={8}>
            {description}
          </Text>
          <Flex wrap="wrap">
            {buttons.map(({ link, title, icon }, i) => (
              <Button
                key={i}
                as="a"
                href={link}
                target="_blank"
                mr={i === 0 ? 4 : 0}
                colorScheme="gray"
              >
                {title} <Icon icon={icon} ml={2} boxSize={4} color="black" />
              </Button>
            ))}
          </Flex>
        </Box>
      </Flex>
    </GridContainer>
  </Box>
);
