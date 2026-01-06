FROM public.ecr.aws/lambda/nodejs:22

COPY dist/ ${LAMBDA_TASK_ROOT}
COPY node_modules/ ${LAMBDA_TASK_ROOT}/node_modules

CMD ["serverless.handler"]